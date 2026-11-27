/**
 * Experiment Lab (ADMIN). All Flagsmith Admin API calls happen here on the server;
 * the admin API key never reaches the browser.
 *
 * Endpoints used (Flagsmith Experimentation, beta):
 *   GET  api/v1/environments/<env key>/experiments/
 *   GET  api/v1/environments/<env key>/experiments/<id>/results/
 *   POST api/v1/environments/<env key>/experiments/<id>/results/refresh/   (once per 5 minutes)
 */
const ExperimentAudit = require('../models/ExperimentAudit');
const { generate } = require('../services/llmService');
const { EVENTS } = require('../config/experiments');

const ADMIN_BASE = (process.env.FLAGSMITH_ADMIN_API_URL || 'https://api.flagsmith.com/api/v1').replace(/\/$/, '');

function config() {
  const key = process.env.FLAGSMITH_ADMIN_API_KEY;
  const env = process.env.FLAGSMITH_ENVIRONMENT_KEY;
  return { key, env, project: process.env.FLAGSMITH_PROJECT_ID || '', ok: Boolean(key && env) };
}

async function flagsmithAdmin(path, method = 'GET') {
  const { key, env } = config();
  const res = await fetch(`${ADMIN_BASE}/environments/${env}/${path}`, {
    method,
    headers: { Authorization: `Api-Key ${key}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(20000),
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { raw: text.slice(0, 300) }; }
  if (!res.ok) {
    const err = new Error(data?.detail || data?.message || `Flagsmith API ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

/**
 * Best-effort extraction of per-variation win probability from the results payload.
 * The beta results schema may change, so we search for rows that carry a win-probability-like field.
 */
function extractVariantStats(node, out = []) {
  if (Array.isArray(node)) {
    node.forEach((n) => extractVariantStats(n, out));
  } else if (node && typeof node === 'object') {
    const keys = Object.keys(node);
    const winKey = keys.find((k) => /win_?prob|chance_to_be_best|prob.*best/i.test(k));
    const nameKey = keys.find((k) => /^(variation|variant|name|label|key)$/i.test(k));
    if (winKey && nameKey && typeof node[winKey] === 'number') {
      const p = node[winKey];
      out.push({
        variation: String(node[nameKey]),
        winProbability: p <= 1 ? Math.round(p * 1000) / 10 : Math.round(p * 10) / 10,
      });
    }
    keys.forEach((k) => extractVariantStats(node[k], out));
  }
  return out;
}

const dashboardLink = (id) => {
  const { env, project } = config();
  return project
    ? `https://app.flagsmith.com/project/${project}/environment/${env}/experiments/${id}`
    : 'https://app.flagsmith.com';
};

async function audit(req, fields) {
  try {
    await ExperimentAudit.create({ ...fields, performedBy: req.user.id, performedByName: req.user.name || '' });
  } catch (e) { console.error('Audit write failed:', e.message); }
}

// GET /api/experiments
exports.list = async (req, res) => {
  if (!config().ok) {
    return res.status(200).json({ success: true, configured: false, experiments: [],
      message: 'Set FLAGSMITH_ADMIN_API_KEY and FLAGSMITH_ENVIRONMENT_KEY in backend/.env to enable live results.' });
  }
  try {
    const listed = await flagsmithAdmin('experiments/');
    const items = Array.isArray(listed) ? listed : listed?.results || [];
    const experiments = await Promise.all(items.map(async (e) => {
      let results = null;
      let resultsError = null;
      try { results = await flagsmithAdmin(`experiments/${e.id}/results/`); }
      catch (err) { resultsError = err.message; }
      const stats = results ? extractVariantStats(results) : [];
      const best = stats.slice().sort((a, b) => b.winProbability - a.winProbability)[0] || null;
      return {
        id: e.id, name: e.name, status: e.status, hypothesis: e.hypothesis || '',
        stats, best, results, resultsError, link: dashboardLink(e.id),
      };
    }));
    return res.json({ success: true, configured: true, experiments });
  } catch (err) {
    console.error('Experiment list failed:', err.message);
    return res.status(502).json({ success: false, message: `Could not load experiments from Flagsmith: ${err.message}` });
  }
};

// POST /api/experiments/:id/refresh
exports.refresh = async (req, res) => {
  if (!config().ok) return res.status(503).json({ success: false, message: 'Flagsmith admin API is not configured.' });
  try {
    await flagsmithAdmin(`experiments/${req.params.id}/results/refresh/`, 'POST');
    await audit(req, { experimentId: req.params.id, action: 'REFRESH_RESULTS' });
    return res.json({ success: true, message: 'Refresh requested. Results update shortly.' });
  } catch (err) {
    const msg = err.status === 429
      ? 'Results can be refreshed at most once every 5 minutes. Try again shortly.'
      : `Refresh failed: ${err.message}`;
    return res.status(err.status === 429 ? 429 : 502).json({ success: false, message: msg });
  }
};

// POST /api/experiments/:id/explain   body: { name, stats }
exports.explain = async (req, res) => {
  const { name = 'experiment', stats = [], hypothesis = '' } = req.body || {};
  if (!Array.isArray(stats) || stats.length === 0) {
    return res.status(400).json({ success: false, message: 'No results to explain yet. Collect data and refresh results first.' });
  }
  const system = `You explain A/B test results to a non-technical college principal in under 120 words.
Use ONLY the numbers provided. Do not declare a winner unless its win probability is 95% or higher; otherwise say the result is not conclusive yet and what to do (collect more data). Mention that results are from a Bayesian analysis.`;
  try {
    const { reply, provider } = await generate({
      system,
      temperature: 0.2,
      messages: [{ role: 'user', content: JSON.stringify({ name, hypothesis, winProbabilityPercentPerVariation: stats.slice(0, 8) }) }],
    });
    await audit(req, { experimentId: req.params.id, experimentName: name, action: 'AI_EXPLAIN' });
    return res.json({ success: true, explanation: reply, provider });
  } catch (err) {
    return res.status(502).json({ success: false, message: 'AI explanation is unavailable right now.' });
  }
};

// POST /api/experiments/:id/approve-rollout   body: { winner, name, note }
// Human approval step. Records the decision and returns the exact steps to apply it in Flagsmith.
exports.approveRollout = async (req, res) => {
  const { winner, name = '', note = '' } = req.body || {};
  if (!winner || typeof winner !== 'string') {
    return res.status(400).json({ success: false, message: 'Choose the winning variation to approve.' });
  }
  await audit(req, {
    experimentId: req.params.id, experimentName: name, action: 'APPROVE_ROLLOUT',
    winner: winner.slice(0, 80), note: String(note).slice(0, 500),
  });
  return res.json({
    success: true,
    message: `Rollout of "${winner}" approved and recorded in the audit log.`,
    nextSteps: [
      'Open the experiment in Flagsmith and click "End Experiment" (freezes results and unlocks the flag).',
      `Set the flag so every user gets "${winner}" (as the default value / 100% allocation).`,
      'After it is stable, remove the losing variations and clean up the flag.',
    ],
    link: dashboardLink(req.params.id),
  });
};

// GET /api/experiments/audit
exports.auditLog = async (req, res) => {
  const rows = await ExperimentAudit.find().sort({ createdAt: -1 }).limit(20).lean();
  res.json({ success: true, data: rows });
};


// ---------------------------------------------------------------------------
// AI Experiment Designer: turns a plain-English goal into a reviewable experiment proposal.
// The AI NEVER changes Flagsmith. It only returns a proposal + the exact CLI commands.
// A human reads, edits and runs them (human-in-the-loop).
// ---------------------------------------------------------------------------
const NAME_RE = /^[a-z][a-z0-9_]{2,40}$/;

function validateProposal(raw) {
  const p = raw && typeof raw === 'object' ? raw : {};
  const flag = String(p.flag || '').trim();
  const metricEvent = String(p.metricEvent || '').trim();
  let variations = Array.isArray(p.variations) ? p.variations.map((v) => String(v).trim()) : [];
  variations = [...new Set(['control', ...variations.filter((v) => v !== 'control')])];
  if (!NAME_RE.test(flag)) throw new Error('AI proposed an invalid flag name.');
  if (!NAME_RE.test(metricEvent)) throw new Error('AI proposed an invalid metric event name.');
  if (variations.length < 2 || variations.length > 4 || !variations.every((v) => NAME_RE.test(v))) {
    throw new Error('AI proposed invalid variations.');
  }
  const split = Math.floor(100 / variations.length);
  return {
    name: String(p.name || flag).slice(0, 80),
    hypothesis: String(p.hypothesis || '').slice(0, 300),
    flag, variations, metricEvent,
    metricNote: String(p.metricNote || '').slice(0, 200),
    needsNewEvent: !Object.values(EVENTS).includes(metricEvent),
    splitPercentPerVariation: split,
  };
}

function buildCommands(pr) {
  const lines = [`flagsmith feature create ${pr.flag} --value control --enabled`];
  pr.variations.filter((v) => v !== 'control').forEach((v) =>
    lines.push(`flagsmith feature variant add ${pr.flag} --value ${v} --key ${v} --weight 0`));
  lines.push(`flagsmith feature get ${pr.flag} --json`);
  return lines;
}

// POST /api/experiments/design   body: { goal }
exports.design = async (req, res) => {
  const goal = String(req.body?.goal || '').trim();
  if (goal.length < 8 || goal.length > 400) {
    return res.status(400).json({ success: false, message: 'Describe your goal in 8-400 characters.' });
  }
  const system = `You design A/B experiments for CampusSphere, a college portal (attendance, marks, assignments, AI assistant).
Reply with ONLY a JSON object, no markdown, with keys:
name (short title), hypothesis (one sentence), flag (snake_case), variations (array of 2-3 snake_case keys; "control" is added automatically),
metricEvent (snake_case event that fires EARLY in a visit, like a click), metricNote (why this metric).
Prefer these events already tracked by the app when they fit: ${Object.values(EVENTS).join(', ')}.`;
  try {
    const { reply, provider } = await generate({ system, temperature: 0.3, messages: [{ role: 'user', content: goal }] });
    const json = JSON.parse(reply.replace(/```json|```/g, '').trim().match(/\{[\s\S]*\}/)[0]);
    const proposal = validateProposal(json);
    await audit(req, { experimentId: 'design', experimentName: proposal.name, action: 'AI_DESIGN', note: goal.slice(0, 200) });
    return res.json({ success: true, proposal, commands: buildCommands(proposal), provider,
      humanStep: 'Review and edit this proposal. Nothing has been created in Flagsmith. Run the commands yourself, then create the metric and experiment (docs/FLAGSMITH_SETUP.md).' });
  } catch (err) {
    console.error('Experiment design failed:', err.message);
    return res.status(422).json({ success: false, message: 'The AI could not produce a valid proposal. Try rephrasing your goal.' });
  }
};

exports._test = { extractVariantStats, validateProposal, buildCommands };

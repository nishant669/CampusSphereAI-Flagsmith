const { generate } = require('../services/llmService');
const flagsmith = require('../services/flagsmithService');
const { buildStudentContext, getAttendanceRecovery } = require('../utils/studentContext');
const { fallbackPlan } = require('../utils/attendanceMath');
const { EVENTS, ANSWER_STYLE_SUFFIX } = require('../config/experiments');

const SYSTEM_PROMPT = `You are CampusSphere AI, a helpful college academic assistant.

Help students with:
1. Programming and coding
2. DSA and interview preparation
3. RGPV examination preparation
4. SQL and database concepts
5. Study plans
6. Assignments and practicals
7. Aptitude and placement preparation
8. College-related academic questions

Explain answers clearly and step-by-step.
Use beginner-friendly language.
If student context is provided, use it to personalise advice (weak subjects, low attendance, upcoming assignments).
Never invent official notices, deadlines, marks or college policies. If the context does not contain something, say you do not have that information.
For assignments, guide the student and explain concepts; do not write the full solution to be submitted.`;

function cleanHistory(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-6)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1500) }));
}

// POST /api/ai/chat
const chat = async (req, res) => {
  try {
    const message = String(req.body?.message || '').trim();
    if (!message || message.length > 2000) {
      return res.status(400).json({ success: false, message: 'Enter a message (maximum 2000 characters).' });
    }

    let system = SYSTEM_PROMPT;
    let variant = 'control';

    if (req.user.role === 'STUDENT') {
      // EXP-3 (server-side): the answer style is chosen by a Flagsmith experiment flag.
      variant = await flagsmith.getExperimentValue(req.user.id, 'ai_answer_style');
      system += ANSWER_STYLE_SUFFIX[variant] || '';
      try {
        const ctx = await buildStudentContext(req.user.studentId);
        if (ctx) system += `\n\n${ctx}`;
      } catch (e) {
        console.error('Student context failed (continuing without it):', e.message);
      }
    }

    const messages = [...cleanHistory(req.body?.history), { role: 'user', content: message }];
    const { reply, provider } = await generate({ system, messages });
    return res.status(200).json({ success: true, reply, provider });
  } catch (error) {
    console.error('CampusSphere AI chat error:', error.message);
    return res.status(502).json({ success: false, message: 'All AI providers are currently unavailable. Please try again later.' });
  }
};

// GET /api/ai/attendance-plan  (STUDENT)
const attendancePlan = async (req, res) => {
  try {
    if (!req.user.studentId) return res.status(400).json({ success: false, message: 'Student profile not found.' });
    const recovery = await getAttendanceRecovery(req.user.studentId);

    if (!recovery.overall.total) {
      return res.status(200).json({ success: true, recovery, plan: 'No attendance has been recorded for you yet.', provider: 'none' });
    }

    const system = `You are CampusSphere AI. Write a short, friendly, prioritised attendance recovery plan for a college student.
Use ONLY the numbers in the JSON provided. Do not calculate or invent any numbers. Max 150 words. Use short bullet points.`;
    let plan;
    let provider = 'rules';
    try {
      const out = await generate({
        system,
        temperature: 0.3,
        messages: [{ role: 'user', content: `Attendance data:\n${JSON.stringify(recovery)}` }],
      });
      plan = out.reply;
      provider = out.provider;
    } catch (e) {
      plan = fallbackPlan(recovery); // never show an error for this feature
    }
    return res.status(200).json({ success: true, recovery, plan, provider });
  } catch (error) {
    console.error('Attendance plan error:', error.message);
    return res.status(500).json({ success: false, message: 'Could not build your attendance plan.' });
  }
};

// POST /api/ai/feedback  { rating: 'up' | 'down' }
const feedback = async (req, res) => {
  const rating = req.body?.rating === 'up' ? 'up' : req.body?.rating === 'down' ? 'down' : null;
  if (!rating) return res.status(400).json({ success: false, message: 'rating must be "up" or "down".' });
  await flagsmith.trackEvent(req.user.id, rating === 'up' ? EVENTS.AI_FEEDBACK_UP : EVENTS.AI_FEEDBACK_DOWN);
  return res.status(200).json({ success: true });
};

module.exports = { chat, attendancePlan, feedback };

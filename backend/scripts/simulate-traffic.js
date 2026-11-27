/**
 * Simulated traffic for the CampusSphere experiments (clearly labelled: identities start with "sim_").
 *
 * Usage:   cd backend && node scripts/simulate-traffic.js [--users 300] [--only ai_assistant_entry]
 * Needs:   FLAGSMITH_SERVER_KEY in backend/.env, experiments created AND started in Flagsmith,
 *          and a connected warehouse.
 *
 * For every simulated user it requests the experiment flag (records the exposure), then fires the
 * experiment's conversion event with a probability that depends on the variation served.
 * Conversion rates live in config/experiments.js (`simulate`). In your demo, say clearly that
 * these numbers are simulated.
 */
require('dotenv').config();
const { Flagsmith } = require('@flagsmith/nodejs');
const { EXPERIMENTS } = require('../config/experiments');

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};

(async () => {
  const environmentKey = process.env.FLAGSMITH_SERVER_KEY;
  if (!environmentKey) {
    console.error('FLAGSMITH_SERVER_KEY is missing in backend/.env');
    process.exit(1);
  }
  const users = Number(arg('users', 300));
  const only = arg('only', null);
  const runId = Date.now().toString(36);
  const flagsmith = new Flagsmith({ environmentKey, enableEvents: true });

  for (const exp of EXPERIMENTS.filter((e) => !only || e.flag === only)) {
    const served = {};
    const converted = {};
    for (let i = 0; i < users; i++) {
      const identifier = `sim_${exp.flag}_${runId}_${i}`; // same id for exposure and conversion
      const flag = await flagsmith.getExperimentFlag(exp.flag, identifier);
      const variation = flag && flag.value != null ? String(flag.value) : 'control';
      served[variation] = (served[variation] || 0) + 1;
      const p = exp.simulate[variation] ?? exp.simulate.control ?? 0.1;
      if (Math.random() < p) {
        await flagsmith.trackEvent(exp.metricEvent, { identifier });
        converted[variation] = (converted[variation] || 0) + 1;
      }
    }
    console.log(`\n${exp.flag}  (event: ${exp.metricEvent})`);
    Object.keys(served).forEach((v) =>
      console.log(`  ${v.padEnd(20)} exposed ${String(served[v]).padStart(4)}   converted ${String(converted[v] || 0).padStart(4)}`)
    );
  }

  await flagsmith.close(); // flushes buffered events before exit
  console.log('\nDone. Wait about a minute, then click "Refresh results" in the Flagsmith dashboard or the Experiment Lab.');
  console.log('If exposures stay at 0: check every variation has a key, the experiment is running, and the warehouse is connected.');
})().catch((e) => { console.error(e); process.exit(1); });

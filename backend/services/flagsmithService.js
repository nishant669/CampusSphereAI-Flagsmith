/**
 * Server-side Flagsmith (experimentation) client.
 * Safe by design: if FLAGSMITH_SERVER_KEY is missing or Flagsmith is unreachable,
 * every helper returns the control experience and never throws.
 */
let client = null;
let initTried = false;

function getClient() {
  if (initTried) return client;
  initTried = true;
  const environmentKey = process.env.FLAGSMITH_SERVER_KEY;
  if (!environmentKey) {
    console.warn('[flagsmith] FLAGSMITH_SERVER_KEY not set - server-side experiments run as control.');
    return null;
  }
  try {
    const { Flagsmith } = require('@flagsmith/nodejs');
    client = new Flagsmith({ environmentKey, enableEvents: true });
  } catch (e) {
    console.error('[flagsmith] init failed:', e.message);
    client = null;
  }
  return client;
}

/** Returns the served variation value (string) and records the exposure. Falls back to 'control'. */
async function getExperimentValue(identifier, flagName) {
  const fs = getClient();
  if (!fs || !identifier) return 'control';
  try {
    const flag = await fs.getExperimentFlag(flagName, String(identifier));
    const value = flag && flag.value != null && flag.enabled !== false ? String(flag.value) : 'control';
    return value || 'control';
  } catch (e) {
    console.error(`[flagsmith] getExperimentFlag(${flagName}) failed:`, e.message);
    return 'control';
  }
}

async function trackEvent(identifier, eventName, options = {}) {
  const fs = getClient();
  if (!fs || !identifier) return false;
  try {
    await fs.trackEvent(eventName, { identifier: String(identifier), ...options });
    return true;
  } catch (e) {
    console.error(`[flagsmith] trackEvent(${eventName}) failed:`, e.message);
    return false;
  }
}

async function close() {
  if (client) { try { await client.close(); } catch (_) { /* ignore */ } }
}

module.exports = { getExperimentValue, trackEvent, close, getClient };

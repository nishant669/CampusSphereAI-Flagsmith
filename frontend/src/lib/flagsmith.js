/**
 * Thin, fail-safe wrapper around the Flagsmith JS SDK (experimentation needs @flagsmith/flagsmith >= 12.4.0).
 * If the key is missing or Flagsmith is unreachable, every call falls back to the control experience.
 */
import flagsmith from '@flagsmith/flagsmith'

let initPromise = null
const served = new Map() // `${identity}:${flag}` -> variation (avoids repeated lookups)
let currentIdentity = null

export function initFlagsmith() {
  if (initPromise) return initPromise
  const environmentID = import.meta.env.VITE_FLAGSMITH_ENV_KEY
  if (!environmentID) {
    console.warn('[flagsmith] VITE_FLAGSMITH_ENV_KEY not set - running the control experience.')
    initPromise = Promise.resolve(false)
    return initPromise
  }
  const options = { environmentID, enableEvents: true }
  // Self-hosted only (optional)
  if (import.meta.env.VITE_FLAGSMITH_API_URL) options.api = import.meta.env.VITE_FLAGSMITH_API_URL
  if (import.meta.env.VITE_FLAGSMITH_EVENTS_URL) {
    options.eventProcessorConfig = { eventsApiUrl: import.meta.env.VITE_FLAGSMITH_EVENTS_URL }
  }
  initPromise = flagsmith
    .init(options)
    .then(() => {
      window.addEventListener('pagehide', () => { try { flagsmith.flushEvents() } catch { /* ignore */ } })
      return true
    })
    .catch((e) => { console.warn('[flagsmith] init failed:', e?.message); return false })
  return initPromise
}

export async function identifyUser(user) {
  if (!user?.userId) return
  // Exposures and conversions are joined per identity: always the Mongo user id (no email, no name).
  const traits = { role: user.role }
  currentIdentity = String(user.userId)
  await flagsmith.identify(currentIdentity, traits)
}

export async function resetUser() {
  currentIdentity = null
  served.clear()
  try { await flagsmith.logout() } catch { /* ignore */ }
}

/** Returns the served variation (string) and records the exposure. Falls back to 'control'. */
export function getExperimentVariant(flagName) {
  if (!currentIdentity) return 'control'
  const cacheKey = `${currentIdentity}:${flagName}`
  if (served.has(cacheKey)) return served.get(cacheKey)
  let value = 'control'
  try {
    const flag = flagsmith.getExperimentFlag(flagName) // evaluates + records the exposure in one call
    if (flag && flag.enabled !== false && flag.value != null && flag.value !== '') value = String(flag.value)
  } catch (e) {
    console.warn(`[flagsmith] getExperimentFlag(${flagName}) failed:`, e?.message)
  }
  served.set(cacheKey, value)
  return value
}

/** Conversion event. Name must exactly match the metric's event in Flagsmith. */
export function track(eventName, options) {
  if (!currentIdentity) return
  try { flagsmith.trackEvent(eventName, options) } catch (e) { console.warn('[flagsmith] trackEvent failed:', e?.message) }
}

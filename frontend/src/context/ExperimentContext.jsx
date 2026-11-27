import React, { createContext, useContext, useEffect, useState } from 'react'
import { useAuth } from './AuthContext'
import { initFlagsmith, identifyUser, resetUser, getExperimentVariant, track } from '../lib/flagsmith'

const ExperimentContext = createContext({ ready: false, identity: null })

export function ExperimentProvider({ children }) {
  const { user } = useAuth()
  const [state, setState] = useState({ ready: false, identity: null })

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const ok = await initFlagsmith()
      if (!ok || cancelled) return
      if (user?.userId) await identifyUser(user)
      else await resetUser()
      if (!cancelled) setState({ ready: true, identity: user?.userId ? String(user.userId) : null })
    })()
    return () => { cancelled = true }
  }, [user?.userId])

  return <ExperimentContext.Provider value={state}>{children}</ExperimentContext.Provider>
}

/**
 * Returns the variation for an experiment flag ('control' until Flagsmith is ready).
 * Pass enabled=false to avoid recording an exposure (e.g. only students with low attendance
 * should be enrolled in the attendance experiment).
 */
export function useExperimentVariant(flagName, enabled = true) {
  const { ready, identity } = useContext(ExperimentContext)
  const [variant, setVariant] = useState('control')
  useEffect(() => {
    if (!enabled || !ready || !identity) { setVariant('control'); return }
    setVariant(getExperimentVariant(flagName))
  }, [flagName, enabled, ready, identity])
  return variant
}

export { track }

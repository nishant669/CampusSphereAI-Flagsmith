import React, { useEffect, useState } from 'react'
import { XMarkIcon, SparklesIcon } from '@heroicons/react/24/outline'
import AIChatPanel from './AIChatPanel'

export const OPEN_ASSISTANT_EVENT = 'campussphere:open-assistant'
export const openAssistant = (prefill = '') =>
  window.dispatchEvent(new CustomEvent(OPEN_ASSISTANT_EVENT, { detail: { prefill } }))

/**
 * Chat drawer for the "ai_assistant_entry" experiment.
 *  - floating_button: shows a persistent button that opens the drawer
 *  - dashboard_card:  the dashboard card opens the same drawer (no floating button)
 *  - control:         drawer is never opened (assistant lives only in Campus Hub)
 */
export default function AssistantDrawer({ showButton }) {
  const [open, setOpen] = useState(false)
  const [prefill, setPrefill] = useState('')
  const [session, setSession] = useState(0)

  useEffect(() => {
    const handler = (e) => { setPrefill(e.detail?.prefill || ''); setSession((s) => s + 1); setOpen(true) }
    window.addEventListener(OPEN_ASSISTANT_EVENT, handler)
    return () => window.removeEventListener(OPEN_ASSISTANT_EVENT, handler)
  }, [])

  return (
    <>
      {showButton && !open && (
        <button onClick={() => openAssistant()} aria-label="Open CampusSphere AI assistant"
          className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full bg-indigo-700 px-5 py-3 font-semibold text-white shadow-lg hover:bg-indigo-800">
          <SparklesIcon className="w-5 h-5" /> Ask AI
        </button>
      )}
      {open && (
        <div className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-md rounded-2xl bg-white p-4 shadow-2xl border">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-slate-900">CampusSphere AI</h3>
            <button onClick={() => setOpen(false)} aria-label="Close"><XMarkIcon className="w-5 h-5 text-slate-500" /></button>
          </div>
          <AIChatPanel key={session} source="drawer" prefill={prefill} heightClass="h-80" />
        </div>
      )}
    </>
  )
}

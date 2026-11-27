import React, { useEffect, useRef, useState } from 'react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { track } from '../lib/flagsmith'
import { EVENTS } from '../constants/events'

/**
 * Reusable CampusSphere AI chat. Used in Campus Hub (control), the floating drawer and the dashboard card.
 * Fires: ai_chat_opened (on mount), ai_message_sent (each send). Thumbs feed the answer-style experiment.
 */
export default function AIChatPanel({ source = 'campus_hub', prefill = '', heightClass = 'h-96' }) {
  const { user } = useAuth()
  const [chat, setChat] = useState([])
  const [question, setQuestion] = useState(prefill)
  const [asking, setAsking] = useState(false)
  const endRef = useRef(null)

  useEffect(() => { track(EVENTS.AI_CHAT_OPENED) }, [])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [chat, asking])

  const send = async (e) => {
    e?.preventDefault()
    const q = question.trim()
    if (!q || asking) return
    const history = chat.slice(-6).map((m) => ({ role: m.role, content: m.text }))
    setQuestion('')
    setChat((c) => [...c, { role: 'user', text: q }])
    setAsking(true)
    track(EVENTS.AI_MESSAGE_SENT)
    try {
      const r = await api.post('/ai/chat', { message: q, history })
      setChat((c) => [...c, { role: 'assistant', text: r.data.reply, provider: r.data.provider }])
    } catch (err) {
      setChat((c) => [...c, { role: 'assistant', text: err.response?.data?.message || 'Unable to reach the AI assistant.' }])
    } finally { setAsking(false) }
  }

  const rate = async (index, rating) => {
    setChat((c) => c.map((m, i) => (i === index ? { ...m, rated: rating } : m)))
    try { await api.post('/ai/feedback', { rating }) } catch { /* feedback is best-effort */ }
  }

  return (
    <div>
      <div className={`${heightClass} overflow-y-auto bg-slate-50 rounded-xl p-4 space-y-3`}>
        {chat.length === 0 ? (
          <div className="text-slate-500 text-sm">
            {user?.role === 'STUDENT'
              ? 'Try: “Which subject should I focus on this week?” or “Create a 30-day DSA plan for a beginner.”'
              : 'Try: “Create a 30-day DSA placement plan for a beginner.”'}
          </div>
        ) : chat.map((m, i) => (
          <div key={i} className={`max-w-[90%] rounded-2xl p-3 text-sm whitespace-pre-wrap ${m.role === 'user' ? 'ml-auto bg-indigo-700 text-white' : 'bg-white border text-slate-800'}`}>
            <b>{m.role === 'user' ? 'You' : 'CampusSphere AI'}</b>
            <p className="mt-1">{m.text}</p>
            {m.role === 'assistant' && m.provider && (
              <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                <span>answered by {m.provider}</span>
                {user?.role === 'STUDENT' && (m.rated
                  ? <span>Thanks for the feedback</span>
                  : <>
                      <button aria-label="Helpful" onClick={() => rate(i, 'up')} className="hover:text-emerald-600">👍</button>
                      <button aria-label="Not helpful" onClick={() => rate(i, 'down')} className="hover:text-red-600">👎</button>
                    </>)}
              </div>
            )}
          </div>
        ))}
        {asking && <p className="text-sm text-slate-500">Thinking…</p>}
        <div ref={endRef} />
      </div>
      <form onSubmit={send} className="flex gap-2 mt-3">
        <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask your academic or placement question…"
          className="flex-1 border rounded-xl px-4 py-3" maxLength={2000} />
        <button disabled={asking} className="bg-indigo-700 text-white px-5 rounded-xl font-semibold disabled:opacity-50">Send</button>
      </form>
      <p className="text-xs text-slate-500 mt-2">AI responses can be inaccurate. Verify exam dates, paper availability and official college information.</p>
    </div>
  )
}

import React, { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../../services/api'
import LoadingSpinner from '../../components/LoadingSpinner'
import ConfirmDialog from '../../components/ConfirmDialog'

const WIN_THRESHOLD = 95

export default function AdminExperimentLab() {
  const [loading, setLoading] = useState(true)
  const [configured, setConfigured] = useState(true)
  const [setupMessage, setSetupMessage] = useState('')
  const [experiments, setExperiments] = useState([])
  const [audit, setAudit] = useState([])
  const [explanations, setExplanations] = useState({})
  const [busy, setBusy] = useState('')
  const [pending, setPending] = useState(null) // { exp, winner }
  const [approval, setApproval] = useState(null)
  const [goal, setGoal] = useState('')
  const [design, setDesign] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [list, log] = await Promise.all([api.get('/experiments'), api.get('/experiments/audit')])
      setConfigured(list.data.configured !== false)
      setSetupMessage(list.data.message || '')
      setExperiments(list.data.experiments || [])
      setAudit(log.data.data || [])
    } catch (e) {
      toast.error(e.response?.data?.message || 'Could not load experiments')
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const refresh = async (exp) => {
    setBusy(`refresh-${exp.id}`)
    try {
      const r = await api.post(`/experiments/${exp.id}/refresh`)
      toast.success(r.data.message)
      setTimeout(load, 4000)
    } catch (e) { toast.error(e.response?.data?.message || 'Refresh failed') }
    finally { setBusy('') }
  }

  const explain = async (exp) => {
    setBusy(`explain-${exp.id}`)
    try {
      const r = await api.post(`/experiments/${exp.id}/explain`, { name: exp.name, hypothesis: exp.hypothesis, stats: exp.stats })
      setExplanations((x) => ({ ...x, [exp.id]: `${r.data.explanation}\n(— ${r.data.provider})` }))
    } catch (e) { toast.error(e.response?.data?.message || 'Explanation failed') }
    finally { setBusy('') }
  }

  const designExperiment = async (e) => {
    e.preventDefault()
    setBusy('design'); setDesign(null)
    try {
      const r = await api.post('/experiments/design', { goal })
      setDesign(r.data)
    } catch (err) { toast.error(err.response?.data?.message || 'Could not design an experiment') }
    finally { setBusy('') }
  }

  const copyCommands = async () => {
    try { await navigator.clipboard.writeText(design.commands.join('\n')); toast.success('Commands copied') }
    catch { toast.error('Copy failed - select the text manually') }
  }

  const confirmRollout = async () => {
    const { exp, winner } = pending
    setPending(null)
    try {
      const r = await api.post(`/experiments/${exp.id}/approve-rollout`, { winner, name: exp.name })
      setApproval({ exp, ...r.data })
      toast.success(r.data.message)
      load()
    } catch (e) { toast.error(e.response?.data?.message || 'Could not record approval') }
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="rounded-3xl bg-gradient-to-r from-indigo-950 via-indigo-800 to-violet-700 p-7 text-white">
        <p className="text-indigo-200 text-sm font-semibold tracking-widest uppercase">Experiment Lab</p>
        <h1 className="text-3xl font-bold mt-2">A campus platform that keeps improving itself</h1>
        <p className="text-indigo-100 mt-2 max-w-2xl">Every student-facing change ships behind a Flagsmith flag, is tested with an A/B experiment, and a human approves the winner.</p>
      </div>

      <div className="card space-y-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900">AI Experiment Designer</h2>
          <p className="text-sm text-gray-600">Describe what you want to improve. The AI proposes a hypothesis, variations and a metric. It never changes Flagsmith: you review the proposal and run the commands yourself.</p>
        </div>
        <form onSubmit={designExperiment} className="flex flex-wrap gap-2">
          <input value={goal} onChange={(e) => setGoal(e.target.value)} maxLength={400} className="flex-1 min-w-[240px] border rounded-xl px-4 py-2"
            placeholder="e.g. Get more students to submit assignments before the deadline" />
          <button disabled={busy === 'design' || goal.trim().length < 8} className="rounded-xl bg-indigo-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {busy === 'design' ? 'Designing…' : 'Design experiment'}
          </button>
        </form>
        {design && (
          <div className="rounded-lg bg-indigo-50 p-4 text-sm text-indigo-950 space-y-2">
            <p className="font-semibold">{design.proposal.name}</p>
            <p>Hypothesis: {design.proposal.hypothesis}</p>
            <p>Flag: <code>{design.proposal.flag}</code> · Variations: {design.proposal.variations.join(', ')} (≈{design.proposal.splitPercentPerVariation}% each) · Metric event: <code>{design.proposal.metricEvent}</code></p>
            {design.proposal.metricNote && <p className="text-indigo-800">Why this metric: {design.proposal.metricNote}</p>}
            {design.proposal.needsNewEvent && <p className="text-amber-800">This event is not tracked by the app yet: add a <code>track()</code> call for it before starting.</p>}
            <pre className="overflow-auto rounded bg-white p-2 text-xs">{design.commands.join('\n')}</pre>
            <div className="flex items-center gap-3">
              <button onClick={copyCommands} className="rounded-lg border bg-white px-3 py-1 text-xs font-semibold">Copy commands</button>
              <span className="text-xs text-indigo-800">Proposed by {design.provider}. {design.humanStep}</span>
            </div>
          </div>
        )}
      </div>

      {!configured && (
        <div className="card border-amber-300 bg-amber-50">
          <h3 className="font-bold text-amber-900">Flagsmith admin API not configured</h3>
          <p className="text-sm text-amber-800 mt-1">{setupMessage}</p>
          <p className="text-sm text-amber-800 mt-1">See <code>docs/FLAGSMITH_SETUP.md</code>. Experiments still run in the student app without this.</p>
        </div>
      )}

      {configured && experiments.length === 0 && <div className="card text-sm text-gray-600">No experiments found in this environment yet.</div>}

      {experiments.map((exp) => {
        const best = exp.best
        const conclusive = best && best.winProbability >= WIN_THRESHOLD && best.variation !== 'control'
        return (
          <div key={exp.id} className="card space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-gray-900">{exp.name}</h2>
                {exp.hypothesis && <p className="text-sm text-gray-600 mt-1">Hypothesis: {exp.hypothesis}</p>}
              </div>
              <span className="badge bg-indigo-100 text-indigo-800">{String(exp.status || 'unknown')}</span>
            </div>

            {exp.stats.length > 0 ? (
              <div className="space-y-2">
                {exp.stats.map((s) => (
                  <div key={s.variation}>
                    <div className="flex justify-between text-sm"><span className="font-medium">{s.variation}</span><span>{s.winProbability}% chance to win</span></div>
                    <div className="h-2 rounded bg-gray-100"><div className="h-2 rounded bg-indigo-600" style={{ width: `${Math.min(100, s.winProbability)}%` }} /></div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">{exp.resultsError ? `Results unavailable: ${exp.resultsError}` : 'No win probability yet. Collecting data (a variation needs 50+ users).'}</p>
            )}

            <div className="flex flex-wrap gap-2">
              <button onClick={() => refresh(exp)} disabled={busy === `refresh-${exp.id}`} className="rounded-lg border px-3 py-2 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50">Refresh results</button>
              <button onClick={() => explain(exp)} disabled={!exp.stats.length || busy === `explain-${exp.id}`} className="rounded-lg border px-3 py-2 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50">Explain in plain English</button>
              <button onClick={() => setPending({ exp, winner: best.variation })} disabled={!conclusive} title={conclusive ? '' : `Needs a non-control variation at ${WIN_THRESHOLD}%+`}
                className="rounded-lg bg-indigo-700 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-40">Approve rollout of winner</button>
              <a href={exp.link} target="_blank" rel="noreferrer" className="rounded-lg px-3 py-2 text-sm font-semibold text-indigo-700 hover:underline">Open in Flagsmith ↗</a>
            </div>

            {explanations[exp.id] && <p className="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-900 whitespace-pre-wrap">{explanations[exp.id]}</p>}
            {approval?.exp.id === exp.id && (
              <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
                <p className="font-semibold">{approval.message}</p>
                <ol className="list-decimal ml-5 mt-1 space-y-1">{approval.nextSteps.map((s) => <li key={s}>{s}</li>)}</ol>
                <a className="underline" href={approval.link} target="_blank" rel="noreferrer">Open the experiment in Flagsmith ↗</a>
              </div>
            )}
            <details className="text-xs text-gray-500"><summary className="cursor-pointer">Raw results payload</summary>
              <pre className="mt-2 max-h-64 overflow-auto rounded bg-gray-50 p-2">{JSON.stringify(exp.results, null, 2)}</pre></details>
          </div>
        )
      })}

      <div className="card">
        <h3 className="font-bold mb-2">Approval audit log</h3>
        {audit.length === 0 ? <p className="text-sm text-gray-500">No actions yet.</p> : (
          <ul className="divide-y text-sm">
            {audit.map((a) => (
              <li key={a._id} className="py-2 flex flex-wrap justify-between gap-2">
                <span><b>{a.action.replace('_', ' ')}</b> · {a.experimentName || `experiment ${a.experimentId}`}{a.winner ? ` → ${a.winner}` : ''}</span>
                <span className="text-gray-500">{a.performedByName} · {new Date(a.createdAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(pending)}
        title="Approve rollout?"
        message={pending ? `You are approving "${pending.winner}" as the winner of "${pending.exp.name}". This is recorded in the audit log. You then apply it in Flagsmith.` : ''}
        onConfirm={confirmRollout}
        onCancel={() => setPending(null)}
        confirmText="Approve rollout"
        variant="primary"
      />
    </div>
  )
}

import React, { useState } from 'react'
import api from '../services/api'
import AttendanceWarningBanner from './AttendanceWarningBanner'
import { useExperimentVariant } from '../context/ExperimentContext'
import { track } from '../lib/flagsmith'
import { EVENTS, FLAGS } from '../constants/events'

/**
 * Experiment "attendance_warning_style".
 *  control          -> the original warning banner
 *  ai_recovery_plan -> banner + "Get my recovery plan" (numbers computed in code, wording by the LLM)
 * Only students who actually see the warning (below 75%) are enrolled, so the flag is evaluated only then.
 */
export default function AttendanceRecovery({ percentage }) {
  const low = Boolean(percentage) && percentage < 75
  const variant = useExperimentVariant(FLAGS.ATTENDANCE_WARNING_STYLE, low)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  if (!low) return <AttendanceWarningBanner percentage={percentage} />

  const getPlan = async () => {
    track(EVENTS.RECOVERY_PLAN_CLICKED)
    setLoading(true); setError('')
    try {
      const r = await api.get('/ai/attendance-plan')
      setResult(r.data)
      track(EVENTS.RECOVERY_PLAN_VIEWED)
    } catch (e) { setError(e.response?.data?.message || 'Could not build your plan right now.') }
    finally { setLoading(false) }
  }

  return (
    <div>
      <AttendanceWarningBanner percentage={percentage} />
      {variant === 'ai_recovery_plan' && (
        <div className="mb-4 -mt-2">
          {!result && (
            <button onClick={getPlan} disabled={loading}
              className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50">
              {loading ? 'Building your plan…' : 'Get my recovery plan'}
            </button>
          )}
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          {result && (
            <div className="card mt-2">
              <h3 className="font-bold mb-2">Your attendance recovery plan</h3>
              <p className="text-sm text-gray-600 mb-3">
                To reach {result.recovery.target}% overall you need <b>{result.recovery.overall.classesNeeded}</b> more classes in a row.
              </p>
              <div className="overflow-x-auto mb-3">
                <table className="min-w-full text-sm">
                  <thead><tr className="text-left text-gray-500"><th className="py-1 pr-4">Subject</th><th className="pr-4">Now</th><th>Classes needed</th></tr></thead>
                  <tbody>
                    {result.recovery.subjects.map((s) => (
                      <tr key={s.subject} className="border-t">
                        <td className="py-1 pr-4">{s.subject}</td>
                        <td className={`pr-4 font-semibold ${s.belowTarget ? 'text-red-600' : 'text-green-600'}`}>{s.percentage}%</td>
                        <td>{s.classesNeeded}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-sm whitespace-pre-wrap text-gray-800">{result.plan}</p>
              <p className="text-xs text-gray-400 mt-2">Numbers are calculated from your attendance records. Wording by {result.provider}.</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

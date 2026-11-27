import React from 'react'
import { SparklesIcon } from '@heroicons/react/24/outline'
import { openAssistant } from './AssistantDrawer'

/** Variation "dashboard_card": a personalised entry point to the assistant on the student dashboard. */
export default function AIDashboardCard({ subjectWise = [], attendancePct }) {
  const weakest = subjectWise
    .filter((s) => s.total > 0)
    .sort((a, b) => a.percentage - b.percentage)[0]
  const name = weakest?.subject?.subjectName
  const prompt = name
    ? `My attendance in ${name} is ${weakest.percentage.toFixed(0)}%. How should I plan this week?`
    : 'Create a study plan for my week.'
  return (
    <div className="mb-4 flex flex-wrap items-center gap-4 rounded-xl border border-indigo-200 bg-indigo-50 p-4">
      <SparklesIcon className="w-8 h-8 text-indigo-700 shrink-0" />
      <div className="flex-1 min-w-[200px]">
        <p className="font-semibold text-indigo-900">Ask CampusSphere AI</p>
        <p className="text-sm text-indigo-800">
          {name ? `Your weakest subject right now is ${name}. Get a personalised plan.` : 'Get a personalised study plan for this week.'}
          {attendancePct ? ` Overall attendance: ${attendancePct.toFixed(1)}%.` : ''}
        </p>
      </div>
      <button onClick={() => openAssistant(prompt)} className="rounded-xl bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800">
        Ask now
      </button>
    </div>
  )
}

/**
 * Single source of truth for the CampusSphere experiments.
 * Flag names, variation keys and event names here MUST match what is created in Flagsmith
 * (see docs/FLAGSMITH_SETUP.md). Event names are case-sensitive.
 */
const EVENTS = {
  AI_CHAT_OPENED: 'ai_chat_opened',
  AI_MESSAGE_SENT: 'ai_message_sent',
  AI_FEEDBACK_UP: 'ai_feedback_up',
  AI_FEEDBACK_DOWN: 'ai_feedback_down',
  RECOVERY_PLAN_CLICKED: 'recovery_plan_clicked',
  RECOVERY_PLAN_VIEWED: 'recovery_plan_viewed',
};

const EXPERIMENTS = [
  {
    flag: 'ai_assistant_entry',
    name: 'Where should the AI assistant live?',
    hypothesis: 'Students send more AI messages when the assistant is on the dashboard than when it is hidden inside Campus Hub.',
    variations: ['control', 'floating_button', 'dashboard_card'],
    metricEvent: EVENTS.AI_MESSAGE_SENT,
    // used only by scripts/simulate-traffic.js: conversion probability per variation
    simulate: { control: 0.12, floating_button: 0.24, dashboard_card: 0.31 },
  },
  {
    flag: 'attendance_warning_style',
    name: 'Plain warning vs AI recovery plan',
    hypothesis: 'Students with low attendance act more often when the warning comes with a concrete AI recovery plan.',
    variations: ['control', 'ai_recovery_plan'],
    metricEvent: EVENTS.RECOVERY_PLAN_CLICKED,
    simulate: { control: 0.03, ai_recovery_plan: 0.28 },
  },
  {
    flag: 'ai_answer_style',
    name: 'Which answer style do students like?',
    hypothesis: 'Answers with a worked example and a follow-up question get more thumbs-up than concise answers.',
    variations: ['control', 'stepwise_examples', 'concise_followups'],
    metricEvent: EVENTS.AI_FEEDBACK_UP,
    simulate: { control: 0.35, stepwise_examples: 0.52, concise_followups: 0.41 },
  },
];

// Extra instructions appended to the system prompt for EXP-3 (server-side prompt experiment)
const ANSWER_STYLE_SUFFIX = {
  control: '',
  stepwise_examples:
    '\nAnswer style: explain step by step, include one short worked example, and end with a one-line recap.',
  concise_followups:
    '\nAnswer style: be concise (under 120 words) and end with one helpful follow-up question for the student.',
};

module.exports = { EVENTS, EXPERIMENTS, ANSWER_STYLE_SUFFIX };

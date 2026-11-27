// Event names are case-sensitive and MUST match the metrics created in Flagsmith
// (and backend/config/experiments.js).
export const EVENTS = {
  AI_CHAT_OPENED: 'ai_chat_opened',
  AI_MESSAGE_SENT: 'ai_message_sent',
  RECOVERY_PLAN_CLICKED: 'recovery_plan_clicked',
  RECOVERY_PLAN_VIEWED: 'recovery_plan_viewed',
}

export const FLAGS = {
  AI_ASSISTANT_ENTRY: 'ai_assistant_entry',            // control | floating_button | dashboard_card
  ATTENDANCE_WARNING_STYLE: 'attendance_warning_style', // control | ai_recovery_plan
}

const mongoose = require('mongoose');

// Human-approval trail for experiment decisions made in the Experiment Lab.
const experimentAuditSchema = new mongoose.Schema(
  {
    experimentId: { type: String, required: true },
    experimentName: { type: String, default: '' },
    action: { type: String, enum: ['REFRESH_RESULTS', 'AI_EXPLAIN', 'AI_DESIGN', 'APPROVE_ROLLOUT'], required: true },
    winner: { type: String, default: '' },
    note: { type: String, default: '', maxlength: 500 },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    performedByName: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ExperimentAudit', experimentAuditSchema);

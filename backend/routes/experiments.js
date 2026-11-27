const express = require('express');
const rateLimit = require('express-rate-limit');
const { protect, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/experimentController');
const router = express.Router();

router.use(protect, authorize('ADMIN'), rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false }));
router.get('/', ctrl.list);
router.get('/audit', ctrl.auditLog);
router.post('/design', ctrl.design);
router.post('/:id/refresh', ctrl.refresh);
router.post('/:id/explain', ctrl.explain);
router.post('/:id/approve-rollout', ctrl.approveRollout);
module.exports = router;

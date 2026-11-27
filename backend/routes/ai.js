const express = require('express');
const rateLimit = require('express-rate-limit');
const { protect, authorize } = require('../middleware/auth');
const { chat, attendancePlan, feedback } = require('../controllers/aiController');
const router = express.Router();
const limiter = (limit) => rateLimit({ windowMs: 60 * 1000, limit, standardHeaders: true, legacyHeaders: false });

router.use(protect);
router.post('/chat', limiter(12), chat);
router.get('/attendance-plan', authorize('STUDENT'), limiter(6), attendancePlan);
router.post('/feedback', authorize('STUDENT'), limiter(30), feedback);
module.exports = router;

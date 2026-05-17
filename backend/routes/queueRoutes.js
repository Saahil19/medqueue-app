const express = require('express');
const router = express.Router();
const {
  getDoctorQueue,
  getQueuePosition,
  callNextPatient,
  getQueueStats,
} = require('../controllers/queueController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/:doctorId', getDoctorQueue);
router.get('/position/:appointmentId', protect, getQueuePosition);
router.post('/:doctorId/next', protect, authorize('doctor'), callNextPatient);
router.get('/:doctorId/stats', protect, authorize('doctor'), getQueueStats);

module.exports = router;    
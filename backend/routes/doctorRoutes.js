const express = require('express');
const router = express.Router();
const {
  getDoctors,
  getDoctor,
  createDoctorProfile,
  updateDoctorProfile,
  getMyProfile,
  getSpecializations,
  rateDoctor,
} = require('../controllers/doctorController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/', getDoctors);
router.get('/specializations', getSpecializations);
router.get('/my-profile', protect, authorize('doctor'), getMyProfile);
router.post('/profile', protect, authorize('doctor'), createDoctorProfile);
router.put('/profile', protect, authorize('doctor'), updateDoctorProfile);
router.get('/:id', getDoctor);
router.post('/:id/rate', protect, authorize('patient'), rateDoctor);

module.exports = router;
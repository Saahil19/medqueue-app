const asyncHandler = require('express-async-handler');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

// @desc   Get all doctors (with filters + search)
// @route  GET /api/doctors
// @access Public
const getDoctors = asyncHandler(async (req, res) => {
  const { specialization, search, page = 1, limit = 9, sortBy = 'rating' } = req.query;

  const query = {};
  if (specialization) query.specialization = new RegExp(specialization, 'i');
  if (search) {
    const users = await User.find({ name: new RegExp(search, 'i') }).select('_id');
    query.user = { $in: users.map((u) => u._id) };
  }

  let sort = {};
  if (sortBy === 'rating') sort = { rating: -1 };
  else if (sortBy === 'experience') sort = { experience: -1 };
  else if (sortBy === 'consultationFee') sort = { consultationFee: 1 };

  const skip = (Number(page) - 1) * Number(limit);
  const total = await Doctor.countDocuments(query);
  const doctors = await Doctor.find(query)
    .populate('user', 'name email avatar phone')
    .skip(skip)
    .limit(Number(limit))
    .sort(sort);

  res.json({
    success: true,
    count: doctors.length,
    total,
    pages: Math.ceil(total / Number(limit)),
    doctors,
  });
});

// @desc   Get a single doctor by ID
// @route  GET /api/doctors/:id
// @access Public
const getDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id).populate('user', 'name email avatar phone');
  if (!doctor) {
    res.status(404);
    throw new Error('Doctor not found');
  }
  res.json({ success: true, doctor });
});

// @desc   Create doctor profile (for doctors only, one per user)
// @route  POST /api/doctors/profile
// @access Private/Doctor
const createDoctorProfile = asyncHandler(async (req, res) => {
  const exists = await Doctor.findOne({ user: req.user._id });
  if (exists) {
    res.status(400);
    throw new Error('Doctor profile already exists. Use PUT /api/doctors/profile to update.');
  }

  const doctor = await Doctor.create({ user: req.user._id, ...req.body });
  await doctor.populate('user', 'name email avatar phone');
  res.status(201).json({ success: true, doctor });
});

// @desc   Update doctor profile
// @route  PUT /api/doctors/profile
// @access Private/Doctor
const updateDoctorProfile = asyncHandler(async (req, res) => {
  let doctor = await Doctor.findOne({ user: req.user._id });
  if (!doctor) {
    res.status(404);
    throw new Error('Doctor profile not found. Create one first via POST /api/doctors/profile');
  }

  // Exclude user from updates
  const { user, _id, ...updates } = req.body;
  Object.assign(doctor, updates);
  await doctor.save();
  await doctor.populate('user', 'name email avatar phone');
  res.json({ success: true, doctor });
});

// @desc   Get logged-in doctor's own profile
// @route  GET /api/doctors/my-profile
// @access Private/Doctor
const getMyProfile = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user._id }).populate('user', 'name email avatar phone');
  if (!doctor) {
    res.status(404);
    throw new Error('No doctor profile found. Please create one via POST /api/doctors/profile');
  }
  res.json({ success: true, doctor });
});

// @desc   Get list of unique specializations
// @route  GET /api/doctors/specializations
// @access Public
const getSpecializations = asyncHandler(async (req, res) => {
  const specializations = await Doctor.distinct('specialization');
  res.json({ success: true, specializations: specializations.filter(Boolean).sort() });
});

// @desc   Rate a doctor
// @route  POST /api/doctors/:id/rate
// @access Private/Patient
const rateDoctor = asyncHandler(async (req, res) => {
  const { rating, review } = req.body;
  if (!rating || rating < 1 || rating > 5) {
    res.status(400);
    throw new Error('Rating must be between 1 and 5');
  }

  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) {
    res.status(404);
    throw new Error('Doctor not found');
  }

  // Replace existing rating by this patient
  doctor.ratings = doctor.ratings.filter(
    (r) => r.patient.toString() !== req.user._id.toString()
  );
  doctor.ratings.push({ patient: req.user._id, rating: Number(rating), review });
  doctor.calculateAverageRating();
  await doctor.save();

  res.json({
    success: true,
    averageRating: doctor.rating,
    totalRatings: doctor.totalRatings,
  });
});

module.exports = {
  getDoctors,
  getDoctor,
  createDoctorProfile,
  updateDoctorProfile,
  getMyProfile,
  getSpecializations,
  rateDoctor,
};

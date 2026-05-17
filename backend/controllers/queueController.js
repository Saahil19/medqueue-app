const asyncHandler = require('express-async-handler');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const { sendQueueAlert } = require('../utils/sendEmail');

// @desc   Get doctor's queue for today
// @route  GET /api/queue/:doctorId
// @access Public
const getDoctorQueue = asyncHandler(async (req, res) => {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);

  const queue = await Appointment.find({
    doctor: req.params.doctorId,
    appointmentDate: { $gte: today, $lte: todayEnd },
    status: { $in: ['confirmed', 'in-queue', 'in-progress'] },
  })
    .populate('patient', 'name phone avatar')
    .sort({ queueNumber: 1 });

  res.json({ success: true, count: queue.length, queue });
});

// @desc   Get patient's queue position for an appointment
// @route  GET /api/queue/position/:appointmentId
// @access Private
const getQueuePosition = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.appointmentId)
    .populate({ path: 'doctor', populate: { path: 'user', select: 'name' } });

  if (!appointment) {
    res.status(404);
    throw new Error('Appointment not found');
  }

  // Ensure the requesting user owns this appointment
  if (appointment.patient.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized');
  }

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);

  const patientsAhead = await Appointment.countDocuments({
    doctor: appointment.doctor._id,
    appointmentDate: { $gte: today, $lte: todayEnd },
    queueNumber: { $lt: appointment.queueNumber },
    status: { $in: ['confirmed', 'in-queue'] },
  });

  const doctorDoc = await Doctor.findById(appointment.doctor._id);
  const slotDur = doctorDoc?.availability?.[0]?.slotDuration || 30;
  const estimatedWait = patientsAhead * slotDur;

  res.json({
    success: true,
    queueNumber: appointment.queueNumber,
    patientsAhead,
    estimatedWaitTime: estimatedWait,
    status: appointment.status,
    doctor: appointment.doctor,
    appointmentDate: appointment.appointmentDate,
    timeSlot: appointment.timeSlot,
  });
});

// @desc   Call next patient (doctor action)
// @route  POST /api/queue/:doctorId/next
// @access Private/Doctor
const callNextPatient = asyncHandler(async (req, res) => {
  const doctorProfile = await Doctor.findOne({ user: req.user._id });
  if (!doctorProfile || doctorProfile._id.toString() !== req.params.doctorId) {
    res.status(403);
    throw new Error('Not authorized to manage this queue');
  }

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);

  // Mark current in-progress as completed
  await Appointment.updateMany(
    {
      doctor: req.params.doctorId,
      appointmentDate: { $gte: today, $lte: todayEnd },
      status: 'in-progress',
    },
    { status: 'completed' }
  );

  // Get next waiting patient
  const next = await Appointment.findOne({
    doctor: req.params.doctorId,
    appointmentDate: { $gte: today, $lte: todayEnd },
    status: { $in: ['confirmed', 'in-queue'] },
  })
    .populate('patient', 'name email phone')
    .sort({ queueNumber: 1 });

  if (!next) {
    // Update doctor's queue count
    await Doctor.findByIdAndUpdate(req.params.doctorId, { currentQueueCount: 0 });
    return res.json({ success: true, message: 'No more patients in the queue today.', appointment: null });
  }

  next.status = 'in-progress';
  await next.save();

  // Update doctor stats
  const remaining = await Appointment.countDocuments({
    doctor: req.params.doctorId,
    appointmentDate: { $gte: today, $lte: todayEnd },
    status: { $in: ['confirmed', 'in-queue'] },
  });
  await Doctor.findByIdAndUpdate(req.params.doctorId, { currentQueueCount: remaining });

  // Notify patient via socket
  const io = req.app.get('io');
  if (io) {
    io.to(`patient-${next.patient._id.toString()}`).emit('your-turn', {
      message: "It's your turn! Please proceed to the doctor's cabin.",
      appointment: next,
    });
    io.to(`doctor-${req.user._id.toString()}`).emit('queue-update', { next });
  }

  // Send email alert to the patient who is now next (2 ahead)
  try {
    const nextNext = await Appointment.findOne({
      doctor: req.params.doctorId,
      appointmentDate: { $gte: today, $lte: todayEnd },
      status: { $in: ['confirmed', 'in-queue'] },
    })
      .populate('patient', 'name email')
      .sort({ queueNumber: 1 });

    if (nextNext && nextNext.patient.email) {
      await sendQueueAlert({
        patientEmail: nextNext.patient.email,
        patientName: nextNext.patient.name,
        doctorName: req.user.name,
        queueNumber: nextNext.queueNumber,
        patientsAhead: 1,
      });
    }
  } catch (emailErr) {
    console.warn('⚠️ Queue alert email failed (non-fatal):', emailErr.message);
  }

  res.json({ success: true, appointment: next });
});

// @desc   Get queue stats for a doctor (today)
// @route  GET /api/queue/:doctorId/stats
// @access Private/Doctor
const getQueueStats = asyncHandler(async (req, res) => {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);

  const base = { doctor: req.params.doctorId, appointmentDate: { $gte: today, $lte: todayEnd } };

  const [total, waiting, inProgress, completed, cancelled, noShow] = await Promise.all([
    Appointment.countDocuments(base),
    Appointment.countDocuments({ ...base, status: { $in: ['confirmed', 'in-queue'] } }),
    Appointment.countDocuments({ ...base, status: 'in-progress' }),
    Appointment.countDocuments({ ...base, status: 'completed' }),
    Appointment.countDocuments({ ...base, status: 'cancelled' }),
    Appointment.countDocuments({ ...base, status: 'no-show' }),
  ]);

  res.json({
    success: true,
    stats: { total, waiting, inProgress, completed, cancelled, noShow },
  });
});

module.exports = { getDoctorQueue, getQueuePosition, callNextPatient, getQueueStats };

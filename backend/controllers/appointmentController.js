const asyncHandler = require('express-async-handler');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const { sendAppointmentConfirmation } = require('../utils/sendEmail');

// @desc   Book an appointment
// @route  POST /api/appointments
// @access Private/Patient
const bookAppointment = asyncHandler(async (req, res) => {
  const { doctorId, appointmentDate, timeSlot, symptoms, type } = req.body;

  if (!doctorId || !appointmentDate || !timeSlot?.start || !timeSlot?.end) {
    res.status(400);
    throw new Error('Doctor, date, and time slot (start & end) are required');
  }

  const doctor = await Doctor.findById(doctorId).populate('user', 'name');
  if (!doctor) {
    res.status(404);
    throw new Error('Doctor not found');
  }
  if (!doctor.isAcceptingAppointments) {
    res.status(400);
    throw new Error('This doctor is not accepting appointments right now');
  }

  // Check for slot conflict on same date
  const apptDate = new Date(appointmentDate);
  const dayStart = new Date(apptDate); dayStart.setHours(0, 0, 0, 0);
  const dayEnd   = new Date(apptDate); dayEnd.setHours(23, 59, 59, 999);

  const conflict = await Appointment.findOne({
    doctor: doctorId,
    appointmentDate: { $gte: dayStart, $lte: dayEnd },
    'timeSlot.start': timeSlot.start,
    status: { $in: ['pending', 'confirmed', 'in-queue', 'in-progress'] },
  });
  if (conflict) {
    res.status(400);
    throw new Error('This time slot is already booked. Please select another.');
  }

  // Assign queue number = count of non-cancelled appts that day + 1
  const count = await Appointment.countDocuments({
    doctor: doctorId,
    appointmentDate: { $gte: dayStart, $lte: dayEnd },
    status: { $ne: 'cancelled' },
  });

  const slotDuration = doctor.availability?.find(
    (a) => a.day === ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][apptDate.getDay()]
  )?.slotDuration || 30;

  const appointment = await Appointment.create({
    patient: req.user._id,
    doctor: doctorId,
    appointmentDate: apptDate,
    timeSlot,
    type: type || 'in-person',
    symptoms,
    queueNumber: count + 1,
    estimatedWaitTime: count * slotDuration,
    amount: doctor.consultationFee,
    status: 'confirmed',
  });

  await appointment.populate([
    { path: 'patient', select: 'name email phone' },
    { path: 'doctor', populate: { path: 'user', select: 'name' } },
  ]);

  // Emit socket event to doctor's room
  const io = req.app.get('io');
  if (io) {
    io.to(`doctor-${doctor.user._id.toString()}`).emit('new-appointment', appointment);
  }

  // Send confirmation email (non-blocking)
  try {
    await sendAppointmentConfirmation({
      patientEmail: req.user.email,
      patientName: req.user.name,
      doctorName: doctor.user.name,
      date: apptDate.toDateString(),
      timeSlot: `${timeSlot.start} – ${timeSlot.end}`,
      queueNumber: appointment.queueNumber,
    });
  } catch (emailErr) {
    console.warn('⚠️ Email send failed (non-fatal):', emailErr.message);
  }

  res.status(201).json({ success: true, appointment });
});

// @desc   Get patient's appointments
// @route  GET /api/appointments/my-appointments
// @access Private/Patient
const getMyAppointments = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const query = { patient: req.user._id };
  if (status) query.status = status;

  const appointments = await Appointment.find(query)
    .populate({ path: 'doctor', populate: { path: 'user', select: 'name avatar' } })
    .sort({ appointmentDate: -1 });

  res.json({ success: true, count: appointments.length, appointments });
});

// @desc   Get doctor's appointments (also used by BookAppointment to find booked slots)
// @route  GET /api/appointments/doctor-appointments
// @access Private/Doctor  OR with ?doctorId= query param (from BookAppointment page)
const getDoctorAppointments = asyncHandler(async (req, res) => {
  const { date, status, doctorId } = req.query;

  let targetDoctorId;

  if (doctorId) {
    // BookAppointment page calls with ?doctorId= to get booked slots
    targetDoctorId = doctorId;
  } else {
    // Doctor fetching their own appointments
    const doctorProfile = await Doctor.findOne({ user: req.user._id });
    if (!doctorProfile) {
      res.status(404);
      throw new Error('Doctor profile not found');
    }
    targetDoctorId = doctorProfile._id;
  }

  const query = { doctor: targetDoctorId };
  if (status) query.status = status;
  if (date) {
    const start = new Date(date); start.setHours(0, 0, 0, 0);
    const end   = new Date(date); end.setHours(23, 59, 59, 999);
    query.appointmentDate = { $gte: start, $lte: end };
  }

  const appointments = await Appointment.find(query)
    .populate('patient', 'name email phone avatar')
    .sort({ appointmentDate: 1, queueNumber: 1 });

  res.json({ success: true, count: appointments.length, appointments });
});

// @desc   Get single appointment
// @route  GET /api/appointments/:id
// @access Private
const getAppointment = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id)
    .populate('patient', 'name email phone')
    .populate({ path: 'doctor', populate: { path: 'user', select: 'name avatar' } });

  if (!appointment) {
    res.status(404);
    throw new Error('Appointment not found');
  }

  const isPatient = appointment.patient._id.toString() === req.user._id.toString();
  const doctorProfile = await Doctor.findOne({ user: req.user._id });
  const isDoctor = doctorProfile && appointment.doctor._id.toString() === doctorProfile._id.toString();

  if (!isPatient && !isDoctor && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized to view this appointment');
  }

  res.json({ success: true, appointment });
});

// @desc   Update appointment status (doctor)
// @route  PUT /api/appointments/:id/status
// @access Private/Doctor
const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const { status, notes } = req.body;
  const validStatuses = ['confirmed', 'in-queue', 'in-progress', 'completed', 'no-show', 'cancelled'];

  if (!validStatuses.includes(status)) {
    res.status(400);
    throw new Error(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
  }

  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    res.status(404);
    throw new Error('Appointment not found');
  }

  appointment.status = status;
  if (notes) appointment.notes = notes;
  await appointment.save();

  await appointment.populate([
    { path: 'patient', select: 'name email' },
    { path: 'doctor', populate: { path: 'user', select: 'name' } },
  ]);

  // Notify patient via socket
  const io = req.app.get('io');
  if (io) {
    io.to(`patient-${appointment.patient._id.toString()}`).emit('appointment-update', appointment);
  }

  res.json({ success: true, appointment });
});

// @desc   Cancel appointment
// @route  PUT /api/appointments/:id/cancel
// @access Private (patient or doctor)
const cancelAppointment = asyncHandler(async (req, res) => {
  const { cancelReason } = req.body;
  const appointment = await Appointment.findById(req.params.id);

  if (!appointment) {
    res.status(404);
    throw new Error('Appointment not found');
  }
  if (['completed', 'cancelled', 'no-show'].includes(appointment.status)) {
    res.status(400);
    throw new Error('Cannot cancel a completed or already cancelled appointment');
  }

  const isPatient = appointment.patient.toString() === req.user._id.toString();
  const doctorProfile = await Doctor.findOne({ user: req.user._id });
  const isDoctor = doctorProfile && appointment.doctor.toString() === doctorProfile._id.toString();

  if (!isPatient && !isDoctor && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized to cancel this appointment');
  }

  appointment.status = 'cancelled';
  appointment.cancelledBy = isPatient ? 'patient' : 'doctor';
  appointment.cancelReason = cancelReason || '';
  await appointment.save();

  res.json({ success: true, appointment });
});

module.exports = {
  bookAppointment,
  getMyAppointments,
  getDoctorAppointments,
  updateAppointmentStatus,
  cancelAppointment,
  getAppointment,
};

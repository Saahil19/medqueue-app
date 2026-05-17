const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
    },
    appointmentDate: {
      type: Date,
      required: [true, 'Appointment date is required'],
    },
    // timeSlot is an object { start: "09:00", end: "09:30" }
    timeSlot: {
      start: { type: String, required: true },
      end: { type: String, required: true },
    },
    type: {
      type: String,
      enum: ['in-person', 'telemedicine'],
      default: 'in-person',
    },
    symptoms: {
      type: String,
      maxlength: [500, 'Symptoms description cannot exceed 500 characters'],
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'in-queue', 'in-progress', 'completed', 'cancelled', 'no-show'],
      default: 'pending',
    },
    queueNumber: {
      type: Number,
    },
    estimatedWaitTime: {
      type: Number, // minutes
      default: 0,
    },
    amount: {
      type: Number, // consultation fee at time of booking
      default: 0,
    },
    notes: {
      type: String,
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
    },
    cancelledBy: {
      type: String,
      enum: ['patient', 'doctor', null],
      default: null,
    },
    cancelReason: {
      type: String,
    },
    // For telemedicine
    meetingLink: {
      type: String,
    },
  },
  { timestamps: true }
);

// Index for fast queue queries
appointmentSchema.index({ doctor: 1, appointmentDate: 1, status: 1 });
appointmentSchema.index({ patient: 1, appointmentDate: -1 });

module.exports = mongoose.model('Appointment', appointmentSchema);

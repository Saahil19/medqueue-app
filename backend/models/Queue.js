const mongoose = require('mongoose');

const queueSchema = new mongoose.Schema(
  {
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    entries: [
      {
        appointment: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Appointment',
        },
        patient: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        queueNumber: Number,
        status: {
          type: String,
          enum: ['waiting', 'in-progress', 'completed', 'skipped'],
          default: 'waiting',
        },
        calledAt: Date,
        completedAt: Date,
      },
    ],
    currentToken: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    averageConsultationTime: {
      type: Number,
      default: 15, // minutes
    },
  },
  { timestamps: true }
);

// Compound index for doctor + date (one queue per doctor per day)
queueSchema.index({ doctor: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Queue', queueSchema);

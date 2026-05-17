const mongoose = require('mongoose');

const availabilitySlotSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      required: true,
    },
    isAvailable: { type: Boolean, default: true },
    startTime: { type: String, default: '09:00' }, // HH:MM
    endTime: { type: String, default: '17:00' },   // HH:MM
    slotDuration: { type: Number, default: 30 },   // minutes
  },
  { _id: false }
);

const doctorSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    specialization: {
      type: String,
      required: [true, 'Specialization is required'],
      trim: true,
    },
    experience: {
      type: Number,
      required: [true, 'Years of experience is required'],
      min: 0,
    },
    qualifications: {
      type: [String],
      default: [],
    },
    bio: {
      type: String,
      maxlength: [1000, 'Bio cannot exceed 1000 characters'],
    },
    consultationFee: {
      type: Number,
      required: [true, 'Consultation fee is required'],
      min: 0,
    },
    hospital: {
      type: String,
      trim: true,
    },
    location: {
      type: String,
      trim: true,
    },
    // Availability per day of week
    availability: {
      type: [availabilitySlotSchema],
      default: () => [
        { day: 'Monday',    isAvailable: true,  startTime: '09:00', endTime: '17:00', slotDuration: 30 },
        { day: 'Tuesday',   isAvailable: true,  startTime: '09:00', endTime: '17:00', slotDuration: 30 },
        { day: 'Wednesday', isAvailable: true,  startTime: '09:00', endTime: '17:00', slotDuration: 30 },
        { day: 'Thursday',  isAvailable: true,  startTime: '09:00', endTime: '17:00', slotDuration: 30 },
        { day: 'Friday',    isAvailable: true,  startTime: '09:00', endTime: '17:00', slotDuration: 30 },
        { day: 'Saturday',  isAvailable: false, startTime: '09:00', endTime: '13:00', slotDuration: 30 },
        { day: 'Sunday',    isAvailable: false, startTime: '09:00', endTime: '13:00', slotDuration: 30 },
      ],
    },
    // Real-time queue stats (updated dynamically)
    currentQueueCount: { type: Number, default: 0 },
    averageWaitTime: { type: Number, default: 0 }, // minutes
    // Ratings
    ratings: [
      {
        patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        rating: { type: Number, min: 1, max: 5 },
        review: String,
        createdAt: { type: Date, default: Date.now },
      },
    ],
    rating: { type: Number, default: 0 },         // alias for averageRating for frontend compat
    totalRatings: { type: Number, default: 0 },
    isAcceptingAppointments: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Recalculate average rating
doctorSchema.methods.calculateAverageRating = function () {
  if (this.ratings.length === 0) {
    this.rating = 0;
    this.totalRatings = 0;
  } else {
    const sum = this.ratings.reduce((acc, r) => acc + r.rating, 0);
    this.rating = Math.round((sum / this.ratings.length) * 10) / 10;
    this.totalRatings = this.ratings.length;
  }
};

module.exports = mongoose.model('Doctor', doctorSchema);

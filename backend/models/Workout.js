const mongoose = require('mongoose');

const workoutSchema = new mongoose.Schema({
  exerciseName: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: ['Cardio', 'Strength', 'Flexibility', 'Sports', 'Other'],
    required: true,
  },
  duration: { type: Number, required: true, min: 1 }, // minutes
  caloriesBurned: { type: Number, required: true, min: 0 },
  sets: { type: Number, min: 1 },
  reps: { type: Number, min: 1 },
  weight: { type: Number, min: 0 }, // kg
  date: { type: Date, required: true, default: Date.now },
  notes: { type: String, trim: true, maxlength: 500 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

module.exports = mongoose.model('Workout', workoutSchema);

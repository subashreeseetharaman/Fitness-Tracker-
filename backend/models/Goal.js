const mongoose = require('mongoose');

const goalSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['WeeklyWorkouts', 'WeeklyCalories', 'WeeklyDuration'],
    required: true,
  },
  target: { type: Number, required: true, min: 1 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

module.exports = mongoose.model('Goal', goalSchema);

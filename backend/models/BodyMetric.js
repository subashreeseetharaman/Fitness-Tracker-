const mongoose = require('mongoose');

const bodyMetricSchema = new mongoose.Schema({
  weight: { type: Number, required: true, min: 1 }, // kg
  bodyFatPercent: { type: Number, min: 0, max: 100 },
  date: { type: Date, required: true, default: Date.now },
  notes: { type: String, trim: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

module.exports = mongoose.model('BodyMetric', bodyMetricSchema);

const express = require('express');
const router = express.Router();
const BodyMetric = require('../models/BodyMetric');
const { protect } = require('../middleware/auth');

router.use(protect);

// GET /api/metrics
router.get('/', async (req, res) => {
  try {
    const metrics = await BodyMetric.find({ createdBy: req.user._id }).sort({ date: -1 });
    res.json(metrics);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/metrics
router.post('/', async (req, res) => {
  try {
    const { weight, bodyFatPercent, date, notes } = req.body;
    if (!weight) return res.status(400).json({ message: 'Weight is required' });
    const metric = await BodyMetric.create({
      weight, bodyFatPercent, date: date || new Date(), notes,
      createdBy: req.user._id,
    });
    res.status(201).json(metric);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/metrics/:id
router.delete('/:id', async (req, res) => {
  try {
    const metric = await BodyMetric.findOneAndDelete({ _id: req.params.id, createdBy: req.user._id });
    if (!metric) return res.status(404).json({ message: 'Entry not found' });
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const Goal = require('../models/Goal');
const Workout = require('../models/Workout');
const { protect } = require('../middleware/auth');

router.use(protect);

// GET /api/goals — Get current goal + progress
router.get('/', async (req, res) => {
  try {
    const goal = await Goal.findOne({ createdBy: req.user._id }).sort({ createdAt: -1 });

    if (!goal) return res.json({ goal: null, progress: 0 });

    // Calculate this week's progress
    const startOfWeek = new Date();
    startOfWeek.setHours(0, 0, 0, 0);
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());

    const thisWeekWorkouts = await Workout.find({
      createdBy: req.user._id,
      date: { $gte: startOfWeek },
    });

    let progress = 0;
    if (goal.type === 'WeeklyWorkouts') progress = thisWeekWorkouts.length;
    else if (goal.type === 'WeeklyCalories')
      progress = thisWeekWorkouts.reduce((s, w) => s + w.caloriesBurned, 0);
    else if (goal.type === 'WeeklyDuration')
      progress = thisWeekWorkouts.reduce((s, w) => s + w.duration, 0);

    res.json({ goal, progress });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/goals — Set or replace goal
router.post('/', async (req, res) => {
  try {
    const { type, target } = req.body;
    if (!type || !target) return res.status(400).json({ message: 'Type and target required' });

    // Replace existing goal
    await Goal.deleteMany({ createdBy: req.user._id });
    const goal = await Goal.create({ type, target, createdBy: req.user._id });
    res.status(201).json(goal);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/goals
router.delete('/', async (req, res) => {
  try {
    await Goal.deleteMany({ createdBy: req.user._id });
    res.json({ message: 'Goal removed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

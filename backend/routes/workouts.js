const express = require('express');
const router = express.Router();
const Workout = require('../models/Workout');
const { protect } = require('../middleware/auth');

// All routes protected
router.use(protect);

// GET /api/workouts/stats/overview — Dashboard aggregates (must be before /:id)
router.get('/stats/overview', async (req, res) => {
  try {
    const userId = req.user._id;
    const allWorkouts = await Workout.find({ createdBy: userId }).sort({ date: 1 });

    // Totals
    const totalWorkouts = allWorkouts.length;
    const totalCalories = allWorkouts.reduce((sum, w) => sum + w.caloriesBurned, 0);
    const totalDuration = allWorkouts.reduce((sum, w) => sum + w.duration, 0);

    // Streak calculation
    const uniqueDays = [...new Set(allWorkouts.map(w =>
      new Date(w.date).toISOString().split('T')[0]
    ))].sort();

    let streak = 0;
    let longestStreak = 0;
    let tempStreak = 1;

    if (uniqueDays.length > 0) {
      for (let i = 1; i < uniqueDays.length; i++) {
        const prev = new Date(uniqueDays[i - 1]);
        const curr = new Date(uniqueDays[i]);
        const diff = (curr - prev) / (1000 * 60 * 60 * 24);
        if (diff === 1) {
          tempStreak++;
        } else {
          longestStreak = Math.max(longestStreak, tempStreak);
          tempStreak = 1;
        }
      }
      longestStreak = Math.max(longestStreak, tempStreak);

      // Current streak (from today backwards)
      const today = new Date().toISOString().split('T')[0];
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      const lastDay = uniqueDays[uniqueDays.length - 1];

      if (lastDay === today || lastDay === yesterday) {
        streak = 1;
        for (let i = uniqueDays.length - 2; i >= 0; i--) {
          const curr = new Date(uniqueDays[i + 1]);
          const prev = new Date(uniqueDays[i]);
          const diff = (curr - prev) / (1000 * 60 * 60 * 24);
          if (diff === 1) streak++;
          else break;
        }
      }
    }

    // This week
    const startOfWeek = new Date();
    startOfWeek.setHours(0, 0, 0, 0);
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    const thisWeekWorkouts = allWorkouts.filter(w => new Date(w.date) >= startOfWeek);
    const thisWeekCount = thisWeekWorkouts.length;
    const thisWeekCalories = thisWeekWorkouts.reduce((s, w) => s + w.caloriesBurned, 0);
    const thisWeekDuration = thisWeekWorkouts.reduce((s, w) => s + w.duration, 0);

    // Category breakdown for pie chart
    const categoryBreakdown = allWorkouts.reduce((acc, w) => {
      acc[w.category] = (acc[w.category] || 0) + 1;
      return acc;
    }, {});
    const categoryData = Object.entries(categoryBreakdown).map(([name, value]) => ({ name, value }));

    // Last 30 days - calories per day line chart
    const last30Days = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayWorkouts = allWorkouts.filter(w =>
        new Date(w.date).toISOString().split('T')[0] === dateStr
      );
      last30Days.push({
        date: dateStr,
        calories: dayWorkouts.reduce((s, w) => s + w.caloriesBurned, 0),
        duration: dayWorkouts.reduce((s, w) => s + w.duration, 0),
        count: dayWorkouts.length,
      });
    }

    // Workouts per day of week bar chart
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const perDayOfWeek = days.map(day => ({ day, count: 0 }));
    allWorkouts.forEach(w => {
      const dayIdx = new Date(w.date).getDay();
      perDayOfWeek[dayIdx].count++;
    });

    res.json({
      totalWorkouts,
      totalCalories,
      totalDuration,
      streak,
      longestStreak,
      thisWeekCount,
      thisWeekCalories,
      thisWeekDuration,
      categoryData,
      last30Days,
      perDayOfWeek,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/workouts/export/csv
router.get('/export/csv', async (req, res) => {
  try {
    const workouts = await Workout.find({ createdBy: req.user._id }).sort({ date: -1 });
    const headers = ['Date', 'Exercise', 'Category', 'Duration(min)', 'Calories', 'Sets', 'Reps', 'Weight(kg)', 'Notes'];
    const rows = workouts.map(w => [
      new Date(w.date).toLocaleDateString(),
      `"${w.exerciseName}"`,
      w.category,
      w.duration,
      w.caloriesBurned,
      w.sets || '',
      w.reps || '',
      w.weight || '',
      `"${(w.notes || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=workouts.csv');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/workouts
router.get('/', async (req, res) => {
  try {
    const { search, category, startDate, endDate, sortBy = 'date', order = 'desc', page = 1, limit = 10 } = req.query;
    const query = { createdBy: req.user._id };

    if (search) query.exerciseName = { $regex: search, $options: 'i' };
    if (category && category !== 'All') query.category = category;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }

    const sortOrder = order === 'asc' ? 1 : -1;
    const validSorts = { date: 'date', duration: 'duration', caloriesBurned: 'caloriesBurned' };
    const sortField = validSorts[sortBy] || 'date';

    const total = await Workout.countDocuments(query);
    const workouts = await Workout.find(query)
      .sort({ [sortField]: sortOrder })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ workouts, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/workouts
router.post('/', async (req, res) => {
  try {
    const { exerciseName, category, duration, caloriesBurned, sets, reps, weight, date, notes } = req.body;
    if (!exerciseName || !category || !duration || caloriesBurned === undefined)
      return res.status(400).json({ message: 'Exercise name, category, duration, and calories are required' });

    const workout = await Workout.create({
      exerciseName, category, duration, caloriesBurned,
      sets, reps, weight, date: date || new Date(), notes,
      createdBy: req.user._id,
    });
    res.status(201).json(workout);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// GET /api/workouts/:id
router.get('/:id', async (req, res) => {
  try {
    const workout = await Workout.findOne({ _id: req.params.id, createdBy: req.user._id });
    if (!workout) return res.status(404).json({ message: 'Workout not found' });
    res.json(workout);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/workouts/:id
router.put('/:id', async (req, res) => {
  try {
    const workout = await Workout.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!workout) return res.status(404).json({ message: 'Workout not found' });
    res.json(workout);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/workouts/:id
router.delete('/:id', async (req, res) => {
  try {
    const workout = await Workout.findOneAndDelete({ _id: req.params.id, createdBy: req.user._id });
    if (!workout) return res.status(404).json({ message: 'Workout not found' });
    res.json({ message: 'Workout deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

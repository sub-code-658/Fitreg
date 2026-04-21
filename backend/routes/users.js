const express = require('express');
const User = require('../models/User');
const Workout = require('../models/Workout');
const Progress = require('../models/Progress');
const ExerciseLog = require('../models/ExerciseLog');
const { auth } = require('../middleware/auth');

const router = express.Router();

router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/profile', auth, async (req, res) => {
  try {
    const { fitnessData } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (fitnessData) {
      Object.keys(fitnessData).forEach(key => {
        if (user.fitnessData[key] !== undefined) {
          user.fitnessData[key] = fitnessData[key];
        }
      });
      user.calculateBMI();
      user.calculateBodyFat();
    }

    await user.save();

    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      bmi: user.bmi,
      bodyFatPercentage: user.bodyFatPercentage,
      fitnessData: user.fitnessData
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ message: 'Server error updating profile' });
  }
});

router.get('/workout-plan', auth, async (req, res) => {
  try {
    const workout = await Workout.findOne({ userId: req.user.id })
      .sort({ createdAt: -1 });
    if (!workout) {
      return res.json({ message: 'No workout plan found', workout: null });
    }
    res.json(workout);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/progress', auth, async (req, res) => {
  try {
    const { weight, workoutsCompleted, caloriesBurned, notes } = req.body;
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const bmi = user.calculateBMI ? user.calculateBMI() : user.bmi;

    const progress = new Progress({
      userId: req.user.id,
      date: new Date(),
      weight: weight || user.fitnessData.weight,
      bmi,
      workoutsCompleted: workoutsCompleted || 0,
      caloriesBurned: caloriesBurned || 0,
      notes: notes || ''
    });

    await progress.save();
    res.status(201).json(progress);
  } catch (error) {
    console.error('Progress error:', error);
    res.status(500).json({ message: 'Server error logging progress' });
  }
});

router.get('/progress', auth, async (req, res) => {
  try {
    const progress = await Progress.find({ userId: req.user.id })
      .sort({ date: -1 })
      .limit(30);
    res.json(progress);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/workout/:workoutId/complete', auth, async (req, res) => {
  try {
    const { dayIndex, exerciseIndex, setsCompleted, repsCompleted, duration, caloriesBurned } = req.body;
    const workout = await Workout.findOne({
      _id: req.params.workoutId,
      userId: req.user.id
    });

    if (!workout) {
      return res.status(404).json({ message: 'Workout not found' });
    }

    const exercise = workout.weeklySchedule[dayIndex]?.exercises[exerciseIndex];
    if (!exercise) {
      return res.status(404).json({ message: 'Exercise not found' });
    }

    const exerciseLog = new ExerciseLog({
      userId: req.user.id,
      workoutId: workout._id,
      dayIndex,
      exerciseIndex,
      exerciseName: exercise.name,
      setsCompleted: setsCompleted || exercise.sets,
      repsCompleted: repsCompleted || exercise.reps,
      duration: duration || 0,
      caloriesBurned: caloriesBurned || exercise.caloriesBurned
    });

    await exerciseLog.save();

    workout.totalExercisesCompleted += 1;
    workout.totalCaloriesBurned += exerciseLog.caloriesBurned;
    await workout.save();

    res.json({
      message: 'Exercise completed',
      exerciseLog,
      workoutStats: {
        totalExercisesCompleted: workout.totalExercisesCompleted,
        totalCaloriesBurned: workout.totalCaloriesBurned
      }
    });
  } catch (error) {
    console.error('Complete exercise error:', error);
    res.status(500).json({ message: 'Server error completing exercise' });
  }
});

router.post('/workout/:workoutId/day/:dayIndex/complete', auth, async (req, res) => {
  try {
    const workout = await Workout.findOne({
      _id: req.params.workoutId,
      userId: req.user.id
    });

    if (!workout) {
      return res.status(404).json({ message: 'Workout not found' });
    }

    const dayIndex = parseInt(req.params.dayIndex);
    const stats = workout.markDayComplete(dayIndex);
    await workout.save();

    res.json({
      message: 'Day marked as complete',
      workout
    });
  } catch (error) {
    console.error('Complete day error:', error);
    res.status(500).json({ message: 'Server error completing day' });
  }
});

router.get('/workout/:workoutId/history', auth, async (req, res) => {
  try {
    const logs = await ExerciseLog.find({
      userId: req.user.id,
      workoutId: req.params.workoutId
    }).sort({ completedAt: -1 });

    const groupedByDay = logs.reduce((acc, log) => {
      if (!acc[log.dayIndex]) acc[log.dayIndex] = [];
      acc[log.dayIndex].push(log);
      return acc;
    }, {});

    res.json({ logs, groupedByDay });
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching history' });
  }
});

router.get('/analytics', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const progressData = await Progress.find({
      userId: req.user.id,
      date: { $gte: thirtyDaysAgo }
    }).sort({ date: 1 });

    const exerciseLogs = await ExerciseLog.find({
      userId: req.user.id,
      completedAt: { $gte: thirtyDaysAgo }
    }).sort({ completedAt: 1 });

    const workoutsThisWeek = await Workout.countDocuments({
      userId: req.user.id,
      createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    });

    const avgCaloriesPerDay = progressData.length > 0
      ? Math.round(progressData.reduce((sum, p) => sum + (p.caloriesBurned || 0), 0) / progressData.length)
      : 0;

    const totalWorkoutsCompleted = progressData.reduce((sum, p) => sum + (p.workoutsCompleted || 0), 0);

    const weightTrend = progressData.length >= 2
      ? {
          start: progressData[0].weight,
          end: progressData[progressData.length - 1].weight,
          change: Math.round((progressData[progressData.length - 1].weight - progressData[0].weight) * 10) / 10
        }
      : null;

    res.json({
      progressData,
      exerciseLogs,
      workoutsThisWeek,
      avgCaloriesPerDay,
      totalWorkoutsCompleted,
      weightTrend,
      currentBMI: user.bmi,
      currentBodyFat: user.bodyFatPercentage,
      streakDays: progressData.length
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ message: 'Server error fetching analytics' });
  }
});

module.exports = router;

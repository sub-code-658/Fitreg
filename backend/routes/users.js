const express = require('express');
const User = require('../models/User');
const Workout = require('../models/Workout');
const Progress = require('../models/Progress');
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
    const { exerciseIndex } = req.body;
    const workout = await Workout.findOne({
      _id: req.params.workoutId,
      userId: req.user.id
    });

    if (!workout) {
      return res.status(404).json({ message: 'Workout not found' });
    }

    res.json({ message: 'Exercise marked as completed', workout });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

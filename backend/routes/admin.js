const express = require('express');
const User = require('../models/User');
const Workout = require('../models/Workout');
const Progress = require('../models/Progress');
const { auth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(auth, requireAdmin);

router.get('/stats', async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'user' });
    const totalTrainers = await User.countDocuments({ role: 'trainer' });
    const totalAdmins = await User.countDocuments({ role: 'admin' });

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentUsers = await User.countDocuments({
      role: 'user',
      createdAt: { $gte: sevenDaysAgo }
    });

    const activeWorkouts = await Workout.countDocuments({
      createdAt: { $gte: sevenDaysAgo }
    });

    const totalProgress = await Progress.countDocuments();

    const previousWeekUsers = await User.countDocuments({
      role: 'user',
      createdAt: {
        $gte: new Date(sevenDaysAgo.getTime() - 7 * 24 * 60 * 60 * 1000),
        $lt: sevenDaysAgo
      }
    });

    const growthPercent = previousWeekUsers > 0
      ? Math.round(((recentUsers - previousWeekUsers) / previousWeekUsers) * 100)
      : recentUsers > 0 ? 100 : 0;

    res.json({
      totalUsers,
      totalTrainers,
      totalAdmins,
      activeWorkouts,
      totalProgress,
      recentUsers,
      growthPercent
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ message: 'Error fetching stats' });
  }
});

router.get('/users', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const search = req.query.search || '';

    const query = { role: 'user' };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await User.countDocuments(query);

    res.json({
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching users' });
  }
});

router.put('/users/:id', async (req, res) => {
  try {
    const { role } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Error updating user' });
  }
});

router.delete('/users/:id', async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await Workout.deleteMany({ userId: req.params.id });
    await Progress.deleteMany({ userId: req.params.id });

    res.json({ message: 'User and related data deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting user' });
  }
});

router.get('/trainers', async (req, res) => {
  try {
    const trainers = await User.find({ role: 'trainer' })
      .select('-password')
      .sort({ createdAt: -1 });
    res.json(trainers);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching trainers' });
  }
});

router.get('/user-growth', async (req, res) => {
  try {
    const sevenDays = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);

      const count = await User.countDocuments({
        role: 'user',
        createdAt: { $gte: date, $lt: nextDate }
      });

      sevenDays.push({
        date: date.toISOString().split('T')[0],
        count
      });
    }

    res.json(sevenDays);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching growth data' });
  }
});

router.get('/analytics/overview', async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const totalUsers = await User.countDocuments({ role: 'user' });
    const activeUsersLast30Days = await User.countDocuments({
      role: 'user',
      lastActive: { $gte: thirtyDaysAgo }
    });

    const totalProgressEntries = await Progress.countDocuments();
    const progressLast30Days = await Progress.countDocuments({
      date: { $gte: thirtyDaysAgo }
    });

    const totalWorkouts = await Workout.countDocuments();
    const workoutsLast30Days = await Workout.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });

    const avgBMI = await User.aggregate([
      { $match: { role: 'user', bmi: { $gt: 0 } } },
      { $group: { _id: null, avgBMI: { $avg: '$bmi' } } }
    ]);

    const progressStats = await Progress.aggregate([
      { $match: { date: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: null,
          avgWeight: { $avg: '$weight' },
          avgCalories: { $avg: '$caloriesBurned' },
          totalWorkouts: { $sum: '$workoutsCompleted' }
        }
      }
    ]);

    const weightProgress = await Progress.find({ date: { $gte: thirtyDaysAgo } })
      .sort({ date: 1 })
      .limit(30)
      .select('date weight');

    res.json({
      totalUsers,
      activeUsersLast30Days,
      activePercentage: totalUsers > 0 ? Math.round((activeUsersLast30Days / totalUsers) * 100) : 0,
      totalProgressEntries,
      progressLast30Days,
      totalWorkouts,
      workoutsLast30Days,
      avgBMI: avgBMI[0]?.avgBMI ? Math.round(avgBMI[0].avgBMI * 10) / 10 : 0,
      avgWeight: Math.round(progressStats[0]?.avgWeight || 0),
      avgCaloriesBurned: Math.round(progressStats[0]?.avgCalories || 0),
      totalWorkoutsCompleted: progressStats[0]?.totalWorkouts || 0,
      weightProgress
    });
  } catch (error) {
    console.error('Analytics overview error:', error);
    res.status(500).json({ message: 'Error fetching analytics' });
  }
});

router.get('/workouts/all', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;

    const workouts = await Workout.find()
      .populate('userId', 'name email')
      .populate('assignedTrainerId', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const total = await Workout.countDocuments();

    res.json({
      workouts,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching workouts' });
  }
});

router.put('/workouts/:id/assign-trainer', async (req, res) => {
  try {
    const { trainerId } = req.body;
    const workout = await Workout.findByIdAndUpdate(
      req.params.id,
      { assignedTrainerId: trainerId },
      { new: true }
    ).populate('userId', 'name email').populate('assignedTrainerId', 'name email');

    if (!workout) {
      return res.status(404).json({ message: 'Workout not found' });
    }

    res.json(workout);
  } catch (error) {
    res.status(500).json({ message: 'Error assigning trainer' });
  }
});

router.get('/progress/all', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;

    const entries = await Progress.find()
      .populate('userId', 'name email')
      .sort({ date: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const total = await Progress.countDocuments();

    res.json({
      entries,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching progress' });
  }
});

module.exports = router;

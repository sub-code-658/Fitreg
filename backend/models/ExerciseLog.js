const mongoose = require('mongoose');

const exerciseLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  workoutId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workout', required: true },
  dayIndex: { type: Number, required: true },
  exerciseIndex: { type: Number, required: true },
  exerciseName: { type: String, required: true },
  setsCompleted: { type: Number, default: 0 },
  repsCompleted: { type: Number, default: 0 },
  duration: { type: Number, default: 0 },
  caloriesBurned: { type: Number, default: 0 },
  completedAt: { type: Date, default: Date.now }
});

exerciseLogSchema.index({ userId: 1, workoutId: 1, completedAt: -1 });

module.exports = mongoose.model('ExerciseLog', exerciseLogSchema);
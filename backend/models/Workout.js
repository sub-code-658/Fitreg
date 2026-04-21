const mongoose = require('mongoose');

const exerciseSchema = new mongoose.Schema({
  name: { type: String, required: true },
  sets: { type: Number, required: true },
  reps: { type: Number, required: true },
  duration: { type: String, default: '' },
  caloriesBurned: { type: Number, default: 0 }
}, { _id: false });

const dayScheduleSchema = new mongoose.Schema({
  day: { type: String, required: true },
  focus: { type: String, required: true },
  exercises: [exerciseSchema]
}, { _id: false });

const workoutSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  planName: { type: String, required: true },
  exercises: [exerciseSchema],
  weeklySchedule: [dayScheduleSchema],
  generatedBy: { type: String, enum: ['ai', 'trainer'], default: 'ai' },
  weekNumber: { type: Number, default: 1 },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Workout', workoutSchema);

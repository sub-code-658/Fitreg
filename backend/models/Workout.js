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
  exercises: [exerciseSchema],
  completed: { type: Boolean, default: false },
  completedAt: { type: Date }
}, { _id: false });

const workoutSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  planName: { type: String, required: true },
  exercises: [exerciseSchema],
  weeklySchedule: [dayScheduleSchema],
  generatedBy: { type: String, enum: ['ai', 'trainer'], default: 'ai' },
  weekNumber: { type: Number, default: 1 },
  status: { type: String, enum: ['active', 'completed', 'paused'], default: 'active' },
  startedAt: { type: Date, default: Date.now },
  completedAt: { type: Date },
  assignedTrainerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  trainerNotes: { type: String, default: '' },
  totalCaloriesBurned: { type: Number, default: 0 },
  totalExercisesCompleted: { type: Number, default: 0 }
});

workoutSchema.index({ userId: 1, status: 1, createdAt: -1 });

workoutSchema.methods.calculateStats = function() {
  let totalCal = 0;
  let totalEx = 0;
  this.weeklySchedule.forEach(day => {
    if (day.completed) {
      day.exercises.forEach(ex => {
        totalCal += ex.caloriesBurned || 0;
        totalEx++;
      });
    }
  });
  this.totalCaloriesBurned = totalCal;
  this.totalExercisesCompleted = totalEx;
  return { totalCaloriesBurned: totalCal, totalExercisesCompleted: totalEx };
};

workoutSchema.methods.markDayComplete = function(dayIndex) {
  if (this.weeklySchedule[dayIndex]) {
    this.weeklySchedule[dayIndex].completed = true;
    this.weeklySchedule[dayIndex].completedAt = new Date();
  }
  const allCompleted = this.weeklySchedule.every(d => d.completed);
  if (allCompleted) {
    this.status = 'completed';
    this.completedAt = new Date();
  }
  return this.calculateStats();
};

module.exports = mongoose.model('Workout', workoutSchema);
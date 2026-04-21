const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user', 'trainer', 'admin'], default: 'user' },
  fitnessData: {
    height: { type: Number, default: 0 },
    weight: { type: Number, default: 0 },
    age: { type: Number, default: 0 },
    gender: { type: String, enum: ['male', 'female', 'other'], default: 'other' },
    fitnessLevel: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },
    goal: { type: String, enum: ['lose_weight', 'build_muscle', 'maintain', 'endurance'], default: 'maintain' }
  },
  bmi: { type: Number, default: 0 },
  bodyFatPercentage: { type: Number, default: 0 },
  lastActive: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
});

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.index({ email: 1 });
userSchema.index({ role: 1, createdAt: -1 });
userSchema.index({ lastActive: -1 });

userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.calculateBMI = function() {
  if (this.fitnessData.height > 0 && this.fitnessData.weight > 0) {
    const heightInMeters = this.fitnessData.height / 100;
    this.bmi = Math.round((this.fitnessData.weight / (heightInMeters ** 2)) * 10) / 10;
  }
  return this.bmi;
};

userSchema.methods.calculateBodyFat = function() {
  const { height, weight, age, gender } = this.fitnessData;
  if (!height || !weight) return 0;

  if (gender === 'male') {
    const bfp = 1.20 * weight + 0.23 * age - 10.8 - 0.3;
    this.bodyFatPercentage = Math.round(Math.max(0, Math.min(100, bfp)) * 10) / 10;
  } else if (gender === 'female') {
    const bfp = 1.20 * weight + 0.23 * age + 5.4;
    this.bodyFatPercentage = Math.round(Math.max(0, Math.min(100, bfp)) * 10) / 10;
  } else {
    const bfp = 1.20 * weight + 0.23 * age - 2.0;
    this.bodyFatPercentage = Math.round(Math.max(0, Math.min(100, bfp)) * 10) / 10;
  }
  return this.bodyFatPercentage;
};

module.exports = mongoose.model('User', userSchema);

const mongoose = require('mongoose');

const progressSchema = new mongoose.Schema({
  day: {
    type: String,
    required: true
  },
  topic: String,
  duration: String,
  status: {
    type: String,
    enum: ['pending', 'in-progress', 'done'],
    default: 'pending'
  },
  completedAt: Date,
  notes: String
});

const studyPlanSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    trim: true,
    lowercase: true
  },
  subjects: [{
    type: String,
    required: true
  }],
  weakTopics: [{
    type: String,
    required: true
  }],
  dailyHours: {
    type: Number,
    required: true,
    min: 1,
    max: 12
  },
  examDate: {
    type: Date,
    required: true
  },
  aiPlan: {
    type: String,
    required: true
  },
  progress: [progressSchema],
  completionPercentage: {
    type: Number,
    default: 0
  },
  totalDays: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'expired'],
    default: 'active'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update completion percentage before saving
studyPlanSchema.pre('save', function(next) {
  if (this.progress && this.progress.length > 0) {
    const completed = this.progress.filter(p => p.status === 'done').length;
    this.completionPercentage = Math.round((completed / this.progress.length) * 100);
  }
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('StudyPlan', studyPlanSchema);
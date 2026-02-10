const generateFallbackPlan = require('./utils/fallbackPlan');
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const bodyParser = require('body-parser');
const OpenAI = require('openai');
const StudyPlan = require('./models/StudyPlan');
const { generateStudyPlanPrompt, parseAIPlanToProgress } = require('./utils/aiPrompts');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Middleware
app.use(helmet({
  contentSecurityPolicy: false,
}));
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ MongoDB Connected Successfully'))
  .catch(err => {
    console.error('❌ MongoDB Connection Error:', err);
    process.exit(1);
  });

// ==================== ROUTES ====================

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date(),
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// Route 1: Create Study Plan
app.post('/api/create-plan', async (req, res) => {
  try {
    const { name, email, subjects, weakTopics, dailyHours, examDate } = req.body;

    // Validation
    if (!name || !subjects || !weakTopics || !dailyHours || !examDate) {
      return res.status(400).json({ 
        error: 'Missing required fields',
        required: ['name', 'subjects', 'weakTopics', 'dailyHours', 'examDate']
      });
    }

    // Check if exam date is in the future
    if (new Date(examDate) <= new Date()) {
      return res.status(400).json({ error: 'Exam date must be in the future' });
    }

    console.log('📝 Generating AI study plan for:', name);

    // Generate AI plan
    const prompt = generateStudyPlanPrompt({
      name,
      subjects,
      weakTopics,
      dailyHours,
      examDate
    });

    let aiPlan;

try {
  const completion = await openai.chat.completions.create({
    model: "gpt-3.5-turbo",
    messages: [
      { role: "system", content: "You are an expert academic mentor." },
      { role: "user", content: prompt }
    ],
    max_tokens: 2000,
    temperature: 0.7
  });

  aiPlan = completion.choices[0].message.content;

} catch (aiError) {
  console.warn("⚠️ OpenAI quota exceeded. Using fallback plan.");

  aiPlan = generateFallbackPlan({
    subjects,
    weakTopics,
    dailyHours,
    examDate
  });
}

    
    // Parse AI plan into structured progress
    const progress = parseAIPlanToProgress(aiPlan);

    // Create study plan document
    const studyPlan = new StudyPlan({
      name,
      email: email || undefined,
      subjects,
      weakTopics,
      dailyHours,
      examDate,
      aiPlan,
      progress,
      totalDays: progress.length
    });

    await studyPlan.save();

    console.log('✅ Study plan created successfully:', studyPlan._id);

    res.json({ 
      success: true, 
      planId: studyPlan._id,
      message: 'Study plan created successfully',
      totalDays: progress.length
    });

  } catch (error) {
    console.error('❌ Error creating study plan:', error);
    
    if (error.code === 'insufficient_quota') {
      return res.status(402).json({ 
        error: 'OpenAI API quota exceeded. Please check your API credits.' 
      });
    }
    
    res.status(500).json({ 
      error: 'Failed to generate study plan',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Route 2: Get Study Plan by ID
app.get('/api/plan/:id', async (req, res) => {
  try {
    const plan = await StudyPlan.findById(req.params.id);
    
    if (!plan) {
      return res.status(404).json({ error: 'Study plan not found' });
    }

    // Update status if exam date has passed
    if (new Date(plan.examDate) < new Date() && plan.status !== 'expired') {
      plan.status = 'expired';
      await plan.save();
    }

    res.json(plan);
  } catch (error) {
    console.error('❌ Error fetching plan:', error);
    res.status(500).json({ error: 'Failed to fetch study plan' });
  }
});

// Route 3: Update Progress
app.post('/api/update-progress', async (req, res) => {
  try {
    const { planId, day, status, notes } = req.body;

    if (!planId || !day || !status) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const plan = await StudyPlan.findById(planId);
    
    if (!plan) {
      return res.status(404).json({ error: 'Study plan not found' });
    }

    const progressItem = plan.progress.find(p => p.day === day);
    
    if (!progressItem) {
      return res.status(404).json({ error: 'Progress item not found' });
    }

    progressItem.status = status;
    if (notes) progressItem.notes = notes;
    if (status === 'done') progressItem.completedAt = new Date();

    // Check if all tasks are completed
    const allCompleted = plan.progress.every(p => p.status === 'done');
    if (allCompleted) {
      plan.status = 'completed';
    }

    await plan.save();

    res.json({ 
      success: true, 
      completionPercentage: plan.completionPercentage,
      status: plan.status
    });

  } catch (error) {
    console.error('❌ Error updating progress:', error);
    res.status(500).json({ error: 'Failed to update progress' });
  }
});

// Route 4: Get All Plans (for admin/testing)
app.get('/api/plans', async (req, res) => {
  try {
    const plans = await StudyPlan.find()
      .select('name subjects examDate status completionPercentage createdAt')
      .sort({ createdAt: -1 })
      .limit(50);
    
    res.json(plans);
  } catch (error) {
    console.error('❌ Error fetching plans:', error);
    res.status(500).json({ error: 'Failed to fetch plans' });
  }
});

// Route 5: Delete Plan
app.delete('/api/plan/:id', async (req, res) => {
  try {
    const plan = await StudyPlan.findByIdAndDelete(req.params.id);
    
    if (!plan) {
      return res.status(404).json({ error: 'Study plan not found' });
    }

    res.json({ success: true, message: 'Study plan deleted' });
  } catch (error) {
    console.error('❌ Error deleting plan:', error);
    res.status(500).json({ error: 'Failed to delete plan' });
  }
});

// Route 6: Get Statistics
app.get('/api/stats', async (req, res) => {
  try {
    const totalPlans = await StudyPlan.countDocuments();
    const activePlans = await StudyPlan.countDocuments({ status: 'active' });
    const completedPlans = await StudyPlan.countDocuments({ status: 'completed' });
    
    const avgCompletion = await StudyPlan.aggregate([
      { $group: { _id: null, avg: { $avg: '$completionPercentage' } } }
    ]);

    res.json({
      totalPlans,
      activePlans,
      completedPlans,
      averageCompletion: Math.round(avgCompletion[0]?.avg || 0)
    });
  } catch (error) {
    console.error('❌ Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error('💥 Server Error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    details: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Start Server
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════╗
║   🚀 SmartStudy AI Server Running   ║
║                                      ║
║   URL: http://localhost:${PORT}       ║
║   ENV: ${process.env.NODE_ENV}                ║
╚══════════════════════════════════════╝
  `);
});

// Graceful Shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await mongoose.connection.close();
  process.exit(0);
});
const express = require('express');
const OpenAI = require('openai');
const Workout = require('../models/Workout');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const router = express.Router();

const sampleWorkoutPlan = {
  planName: "7-Day Full Body Transformation",
  weeklySchedule: [
    {
      day: "Monday",
      focus: "Chest & Triceps",
      exercises: [
        { name: "Bench Press", sets: 4, reps: 10, duration: "45 min", caloriesBurned: 300 },
        { name: "Incline Dumbbell Fly", sets: 3, reps: 12, duration: "30 min", caloriesBurned: 180 },
        { name: "Tricep Pushdown", sets: 3, reps: 15, duration: "20 min", caloriesBurned: 120 },
        { name: "Cable Crossover", sets: 3, reps: 12, duration: "20 min", caloriesBurned: 140 }
      ]
    },
    {
      day: "Tuesday",
      focus: "Back & Biceps",
      exercises: [
        { name: "Deadlift", sets: 4, reps: 8, duration: "45 min", caloriesBurned: 350 },
        { name: "Pull-ups", sets: 3, reps: 10, duration: "25 min", caloriesBurned: 200 },
        { name: "Barbell Row", sets: 4, reps: 10, duration: "35 min", caloriesBurned: 280 },
        { name: "Bicep Curl", sets: 3, reps: 12, duration: "20 min", caloriesBurned: 100 }
      ]
    },
    {
      day: "Wednesday",
      focus: "Legs & Core",
      exercises: [
        { name: "Squats", sets: 4, reps: 10, duration: "50 min", caloriesBurned: 400 },
        { name: "Leg Press", sets: 3, reps: 12, duration: "35 min", caloriesBurned: 300 },
        { name: "Lunges", sets: 3, reps: 10, duration: "25 min", caloriesBurned: 200 },
        { name: "Plank", sets: 3, reps: 1, duration: "60 sec", caloriesBurned: 80 }
      ]
    },
    {
      day: "Thursday",
      focus: "Active Rest & Cardio",
      exercises: [
        { name: "Light Jogging", sets: 1, reps: 1, duration: "30 min", caloriesBurned: 250 },
        { name: "Yoga Stretching", sets: 1, reps: 1, duration: "30 min", caloriesBurned: 100 },
        { name: "Foam Rolling", sets: 1, reps: 1, duration: "15 min", caloriesBurned: 50 }
      ]
    },
    {
      day: "Friday",
      focus: "Shoulders & Abs",
      exercises: [
        { name: "Overhead Press", sets: 4, reps: 10, duration: "40 min", caloriesBurned: 280 },
        { name: "Lateral Raises", sets: 3, reps: 15, duration: "25 min", caloriesBurned: 150 },
        { name: "Face Pulls", sets: 3, reps: 15, duration: "20 min", caloriesBurned: 120 },
        { name: "Hanging Leg Raise", sets: 3, reps: 12, duration: "20 min", caloriesBurned: 130 }
      ]
    },
    {
      day: "Saturday",
      focus: "Full Body HIIT",
      exercises: [
        { name: "Burpees", sets: 4, reps: 15, duration: "40 min", caloriesBurned: 450 },
        { name: "Mountain Climbers", sets: 4, reps: 20, duration: "30 min", caloriesBurned: 350 },
        { name: "Jump Squats", sets: 4, reps: 15, duration: "25 min", caloriesBurned: 300 },
        { name: "Battle Ropes", sets: 3, reps: 30, duration: "20 min", caloriesBurned: 280 }
      ]
    },
    {
      day: "Sunday",
      focus: "Rest & Recovery",
      exercises: [
        { name: "Deep Stretching", sets: 1, reps: 1, duration: "45 min", caloriesBurned: 120 },
        { name: "Meditation", sets: 1, reps: 1, duration: "20 min", caloriesBurned: 40 },
        { name: "Light Walk", sets: 1, reps: 1, duration: "30 min", caloriesBurned: 150 }
      ]
    }
  ]
};

router.post('/generate', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { fitnessData } = user;
    const { height, weight, age, gender, fitnessLevel, goal } = fitnessData;

    let planData;

    if (process.env.OPENAI_API_KEY) {
      try {
        const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

        const prompt = `You are a professional fitness trainer and nutritionist. Generate a 7-day personalized workout plan for a ${age} year old ${gender} with BMI ${user.bmi || 'normal'}, fitness level ${fitnessLevel}, goal: ${goal}. Return ONLY valid JSON with this structure: { planName: string, weeklySchedule: [{ day: string, focus: string, exercises: [{ name: string, sets: number, reps: number, duration: string, caloriesBurned: number }] }] }. Make it challenging but achievable for their fitness level.`;

        const completion = await client.chat.completions.create({
          model: 'gpt-3.5-turbo',
          messages: [
            { role: 'system', content: 'You are a professional fitness trainer and nutritionist.' },
            { role: 'user', content: prompt }
          ],
          max_tokens: 2000,
          temperature: 0.7
        });

        const responseText = completion.choices[0].message.content;
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);

        if (jsonMatch) {
          planData = JSON.parse(jsonMatch[0]);
        } else {
          planData = sampleWorkoutPlan;
        }
      } catch (aiError) {
        console.error('OpenAI API error:', aiError);
        planData = sampleWorkoutPlan;
      }
    } else {
      planData = sampleWorkoutPlan;
    }

    const allExercises = planData.weeklySchedule.flatMap(day => day.exercises);

    const workout = new Workout({
      userId: user._id,
      planName: planData.planName,
      exercises: allExercises,
      weeklySchedule: planData.weeklySchedule,
      generatedBy: process.env.OPENAI_API_KEY ? 'ai' : 'trainer',
      weekNumber: 1,
      createdAt: new Date()
    });

    await workout.save();

    res.status(201).json(workout);
  } catch (error) {
    console.error('Workout generation error:', error);
    res.status(500).json({ message: 'Error generating workout plan' });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    const workouts = await Workout.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(10);
    res.json(workouts);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const workout = await Workout.findOne({
      _id: req.params.id,
      userId: req.user.id
    });
    if (!workout) {
      return res.status(404).json({ message: 'Workout not found' });
    }
    res.json(workout);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

# FitReg Project

## Overview

FitReg is a full-stack fitness tracking platform with three main components:
- **Backend**: Node.js + Express API with MongoDB
- **Admin Web**: React + Tailwind admin dashboard
- **User Mobile**: React Native (Expo) mobile app

## Key Files

### Backend
- `backend/server.js` - Express server entry point
- `backend/routes/auth.js` - Authentication (register, login, refresh)
- `backend/routes/users.js` - User profile, workouts, progress, analytics
- `backend/routes/workouts.js` - Workout generation (AI)
- `backend/routes/admin.js` - Admin stats, user management
- `backend/models/User.js` - User schema with BMI/body fat calculation
- `backend/models/Workout.js` - Workout plan schema
- `backend/models/Progress.js` - Progress tracking schema
- `backend/models/ExerciseLog.js` - Exercise completion logs

### Admin Web
- `admin-web/src/App.js` - Router and route definitions
- `admin-web/src/pages/AdminDashboard.jsx` - Main dashboard with charts
- `admin-web/src/pages/AnalyticsPage.jsx` - Detailed analytics
- `admin-web/src/pages/ProgressPage.jsx` - All progress entries

### Mobile App
- `user-mobile/App.js` - Main app with auth and tab navigation
- `user-mobile/config.js` - API URL configuration

## Commands

```bash
# Backend
cd backend && npm install && npm run dev

# Admin Web
cd admin-web && npm install && npm start

# Mobile App
cd user-mobile && npm install && npx expo start
```

## Database

MongoDB at `mongodb://localhost:27017/fitreg`

## API Base URL

Mobile app connects to: `http://localhost:8080/api`
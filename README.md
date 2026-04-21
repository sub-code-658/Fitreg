# FitReg - Fitness Tracking Platform

A full-stack fitness tracking application with a React Native mobile app, React admin dashboard, and Node.js backend.

## Architecture

```
FitReg
├── backend/              # Node.js + Express API
│   ├── models/          # Mongoose schemas
│   ├── routes/          # API endpoints
│   └── middleware/       # Auth middleware
├── admin-web/           # React admin dashboard
└── user-mobile/         # React Native mobile app
```

## Tech Stack

| Component | Technology |
|-----------|-------------|
| Backend | Node.js, Express, MongoDB, JWT |
| Admin Web | React, Tailwind CSS, Recharts |
| Mobile App | React Native (Expo), Navigation |
| Database | MongoDB with Mongoose ODM |

## Features

### Backend API
- JWT authentication with refresh tokens
- User profile management with BMI/body fat calculation
- AI-powered workout plan generation (OpenAI)
- Admin analytics and user management
- Progress tracking with exercise logging

### Admin Dashboard
- Real-time analytics with charts
- User/trainer/workout management
- Role-based access control
- Progress monitoring

### Mobile App
- Workout plan viewing and tracking
- Exercise completion logging
- Rest timer functionality
- Progress logging and analytics
- Profile management

## Setup

### Prerequisites
- Node.js 18+
- MongoDB 6+
- npm or yarn

### Backend

```bash
cd backend
cp .env.example .env  # Edit with your MongoDB URI and OpenAI key
npm install
npm run dev
```

### Admin Web

```bash
cd admin-web
npm install
npm start
```

### Mobile App

```bash
cd user-mobile
npm install
npx expo start
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh token
- `GET /api/auth/me` - Get current user

### Users
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update profile
- `GET /api/users/workout-plan` - Get workout plan
- `POST /api/users/progress` - Log progress
- `GET /api/users/progress` - Get progress history
- `GET /api/users/analytics` - Get analytics data

### Workouts
- `POST /api/workouts/generate` - Generate workout plan
- `GET /api/workouts/` - Get user workouts
- `POST /api/users/workout/:id/complete` - Complete exercise
- `POST /api/users/workout/:id/day/:index/complete` - Complete day

### Admin
- `GET /api/admin/stats` - Dashboard stats
- `GET /api/admin/users` - List users
- `GET /api/admin/trainers` - List trainers
- `GET /api/admin/analytics/overview` - Analytics data
- `GET /api/admin/workouts/all` - All workouts
- `GET /api/admin/progress/all` - All progress entries

## Environment Variables

```env
PORT=8080
MONGODB_URI=mongodb://localhost:27017/fitreg
JWT_SECRET=your-secret-key
OPENAI_API_KEY=your-openai-key
```

## Default Admin Account

Register via the admin web interface at `/register`.
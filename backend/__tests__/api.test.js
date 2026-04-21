const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

let mongoServer;
let app;
let User;
let Workout;
let Progress;
let ExerciseLog;
let server;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  process.env.MONGODB_URI = mongoUri;
  process.env.JWT_SECRET = 'test_secret';

  await mongoose.connect(mongoUri);

  User = require('./models/User');
  Workout = require('./models/Workout');
  Progress = require('./models/Progress');
  ExerciseLog = require('./models/ExerciseLog');

  app = require('./server');
  server = app.listen(0);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
  server.close();
});

beforeEach(async () => {
  await User.deleteMany({});
  await Workout.deleteMany({});
  await Progress.deleteMany({});
  await ExerciseLog.deleteMany({});
});

describe('Auth Routes', () => {
  describe('POST /api/auth/register', () => {
    it('should register a new user', async () => {
      const res = await request(server)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: 'test@example.com',
          password: 'password123',
          fitnessData: { height: 175, weight: 70, age: 25, gender: 'male' }
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('token');
      expect(res.body).toHaveProperty('refreshToken');
      expect(res.body.user).toHaveProperty('name', 'Test User');
      expect(res.body.user).toHaveProperty('email', 'test@example.com');
    });

    it('should fail with duplicate email', async () => {
      await request(server)
        .post('/api/auth/register')
        .send({ name: 'User 1', email: 'dup@example.com', password: 'password' });

      const res = await request(server)
        .post('/api/auth/register')
        .send({ name: 'User 2', email: 'dup@example.com', password: 'password' });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('already exists');
    });

    it('should fail with short password', async () => {
      const res = await request(server)
        .post('/api/auth/register')
        .send({ name: 'Test', email: 'test@example.com', password: '123' });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('at least 6 characters');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(server)
        .post('/api/auth/register')
        .send({ name: 'Test User', email: 'login@example.com', password: 'password123' });
    });

    it('should login with valid credentials', async () => {
      const res = await request(server)
        .post('/api/auth/login')
        .send({ email: 'login@example.com', password: 'password123' });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user).toHaveProperty('email', 'login@example.com');
    });

    it('should fail with wrong password', async () => {
      const res = await request(server)
        .post('/api/auth/login')
        .send({ email: 'login@example.com', password: 'wrongpassword' });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Invalid credentials');
    });

    it('should fail with non-existent email', async () => {
      const res = await request(server)
        .post('/api/auth/login')
        .send({ email: 'nonexistent@example.com', password: 'password' });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Invalid credentials');
    });
  });

  describe('POST /api/auth/refresh', () => {
    it('should return new tokens with valid refresh token', async () => {
      const registerRes = await request(server)
        .post('/api/auth/register')
        .send({ name: 'Test User', email: 'refresh@example.com', password: 'password123' });

      const res = await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken: registerRes.body.refreshToken });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body).toHaveProperty('refreshToken');
    });
  });
});

describe('User Routes', () => {
  let token;
  let userId;

  beforeEach(async () => {
    const res = await request(server)
      .post('/api/auth/register')
      .send({ name: 'Test User', email: 'user@example.com', password: 'password123' });
    token = res.body.token;
    userId = res.body.user.id;
  });

  describe('GET /api/users/profile', () => {
    it('should get user profile', async () => {
      const res = await request(server)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('name', 'Test User');
      expect(res.body).not.toHaveProperty('password');
    });

    it('should fail without token', async () => {
      const res = await request(server).get('/api/users/profile');
      expect(res.status).toBe(401);
    });
  });

  describe('PUT /api/users/profile', () => {
    it('should update user fitness data', async () => {
      const res = await request(server)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${token}`)
        .send({
          fitnessData: { height: 180, weight: 75, age: 30 }
        });

      expect(res.status).toBe(200);
      expect(res.body.fitnessData).toHaveProperty('height', 180);
      expect(res.body).toHaveProperty('bmi');
    });
  });

  describe('POST /api/users/progress', () => {
    it('should log progress', async () => {
      const res = await request(server)
        .post('/api/users/progress')
        .set('Authorization', `Bearer ${token}`)
        .send({
          weight: 75,
          workoutsCompleted: 3,
          caloriesBurned: 500
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('weight', 75);
    });
  });

  describe('GET /api/users/progress', () => {
    beforeEach(async () => {
      await request(server)
        .post('/api/users/progress')
        .set('Authorization', `Bearer ${token}`)
        .send({ weight: 70, workoutsCompleted: 1, caloriesBurned: 300 });
    });

    it('should get progress history', async () => {
      const res = await request(server)
        .get('/api/users/progress')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
    });
  });
});

describe('Workout Routes', () => {
  let token;

  beforeEach(async () => {
    const res = await request(server)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: 'workout@example.com',
        password: 'password123',
        fitnessData: { height: 175, weight: 70, age: 25, gender: 'male', fitnessLevel: 'intermediate' }
      });
    token = res.body.token;
  });

  describe('POST /api/workouts/generate', () => {
    it('should generate a workout plan', async () => {
      const res = await request(server)
        .post('/api/workouts/generate')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('planName');
      expect(res.body).toHaveProperty('weeklySchedule');
      expect(res.body.weeklySchedule).toHaveLength(7);
    });
  });

  describe('GET /api/users/workout-plan', () => {
    beforeEach(async () => {
      await request(server)
        .post('/api/workouts/generate')
        .set('Authorization', `Bearer ${token}`);
    });

    it('should get current workout plan', async () => {
      const res = await request(server)
        .get('/api/users/workout-plan')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('workout');
    });
  });
});

describe('Admin Routes', () => {
  let adminToken;
  let userToken;

  beforeEach(async () => {
    const adminRes = await request(server)
      .post('/api/auth/register')
      .send({ name: 'Admin', email: 'admin@example.com', password: 'password123', role: 'admin' });
    adminToken = adminRes.body.token;

    const userRes = await request(server)
      .post('/api/auth/register')
      .send({ name: 'User', email: 'user@example.com', password: 'password123' });
    userToken = userRes.body.token;
  });

  describe('GET /api/admin/stats', () => {
    it('should get admin stats', async () => {
      const res = await request(server)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('totalUsers');
      expect(res.body).toHaveProperty('totalTrainers');
    });

    it('should deny non-admin access', async () => {
      const res = await request(server)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(403);
    });
  });

  describe('GET /api/admin/users', () => {
    it('should get paginated users', async () => {
      const res = await request(server)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('users');
      expect(res.body).toHaveProperty('pagination');
    });

    it('should filter users by search', async () => {
      const res = await request(server)
        .get('/api/admin/users?search=Admin')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.users.some(u => u.name === 'Admin')).toBe(true);
    });
  });

  describe('GET /api/admin/analytics/overview', () => {
    it('should get analytics overview', async () => {
      const res = await request(server)
        .get('/api/admin/analytics/overview')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('totalUsers');
    });
  });
});
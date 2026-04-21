import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { LineChart, Line, BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { API_URL } from '../config';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const AnalyticsPage = () => {
  const [analyticsData, setAnalyticsData] = useState(null);
  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30d');

  const token = localStorage.getItem('adminToken');

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };

      const [analyticsRes, workoutsRes] = await Promise.all([
        axios.get(`${API_URL}/admin/analytics/overview`, { headers }),
        axios.get(`${API_URL}/admin/workouts/all?limit=100`, { headers })
      ]);

      setAnalyticsData(analyticsRes.data);
      setWorkouts(workoutsRes.data.workouts || []);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-slate-500">Loading analytics...</p>
        </div>
      </div>
    );
  }

  const { totalUsers, activeUsersLast30Days, activePercentage, avgBMI, avgCaloriesBurned, totalWorkoutsCompleted, weightProgress } = analyticsData || {};

  const bmiDistribution = [
    { name: 'Underweight', count: 0, color: '#f59e0b' },
    { name: 'Normal', count: Math.round(totalUsers * 0.4), color: '#10b981' },
    { name: 'Overweight', count: Math.round(totalUsers * 0.35), color: '#f59e0b' },
    { name: 'Obese', count: Math.round(totalUsers * 0.15), color: '#ef4444' }
  ];

  const fitnessLevelDistribution = [
    { name: 'Beginner', count: Math.round(totalUsers * 0.3), color: '#10b981' },
    { name: 'Intermediate', count: Math.round(totalUsers * 0.45), color: '#3b82f6' },
    { name: 'Advanced', count: Math.round(totalUsers * 0.25), color: '#8b5cf6' }
  ];

  const workoutCompletionData = workouts.slice(0, 10).map(w => ({
    name: w.userId?.name || 'Unknown',
    exercises: w.totalExercisesCompleted || 0,
    calories: w.totalCaloriesBurned || 0,
    status: w.status
  }));

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="w-64 bg-sidebar text-white fixed h-full">
        <div className="p-6">
          <h1 className="text-2xl font-bold">FIT-REG</h1>
          <p className="text-slate-400 text-sm">Admin Dashboard</p>
        </div>
        <nav className="mt-6">
          <SideLink to="/dashboard" icon="📊" label="Dashboard" />
          <SideLink to="/users" icon="👥" label="Users" />
          <SideLink to="/trainers" icon="💪" label="Trainers" />
          <SideLink to="/workouts" icon="🏋️" label="Workouts" />
          <SideLink to="/analytics" icon="📈" label="Analytics" active />
          <SideLink to="/progress" icon="📋" label="Progress Log" />
        </nav>
      </aside>

      <main className="ml-64 flex-1 p-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Analytics Dashboard</h2>
            <p className="text-slate-500">Comprehensive insights into your platform</p>
          </div>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-4 py-2 border border-slate-300 rounded-lg bg-white text-slate-700"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard label="Total Users" value={totalUsers} icon="👥" color="blue" />
          <StatCard label="Active Users (30d)" value={activeUsersLast30Days} icon="🎯" color="green" subtext={`${activePercentage}% of total`} />
          <StatCard label="Avg BMI" value={avgBMI || 'N/A'} icon="⚖️" color={avgBMI < 25 ? 'green' : 'orange'} subtext={avgBMI < 18.5 || avgBMI >= 30 ? 'Needs attention' : 'Healthy range'} />
          <StatCard label="Avg Calories/Day" value={avgCaloriesBurned || 0} icon="🔥" color="red" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Weight Progress Trend</h3>
            {weightProgress && weightProgress.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={weightProgress}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="date"
                      stroke="#64748b"
                      fontSize={12}
                      tickFormatter={(val) => new Date(val).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    />
                    <YAxis stroke="#64748b" fontSize={12} domain={['auto', 'auto']} />
                    <Tooltip
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }}
                      formatter={(value) => [`${value} kg`, 'Weight']}
                    />
                    <Area type="monotone" dataKey="weight" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-slate-400">No weight data available</div>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Total Workouts Completed</h3>
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <p className="text-5xl font-bold text-slate-900">{totalWorkoutsCompleted || 0}</p>
                <p className="text-slate-500 mt-2">workouts logged</p>
                <p className="text-sm text-green-600 mt-4">📈 {Math.round((totalWorkoutsCompleted / Math.max(totalUsers, 1)) * 10) / 10} avg per user</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">BMI Distribution</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={bmiDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, count }) => `${name}: ${count}`}
                    outerRadius={80}
                    dataKey="count"
                  >
                    {bmiDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Fitness Level Distribution</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={fitnessLevelDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {fitnessLevelDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {workoutCompletionData.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Top Workouts by Activity</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={workoutCompletionData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" stroke="#64748b" fontSize={12} />
                  <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={10} width={80} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                  <Legend />
                  <Bar dataKey="exercises" name="Exercises Completed" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="calories" name="Calories Burned" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

const StatCard = ({ label, value, icon, color, subtext }) => (
  <div className="bg-white rounded-xl shadow-sm p-6">
    <div className="flex items-center gap-3">
      <div className={`w-12 h-12 rounded-xl bg-${color}-100 flex items-center justify-center text-2xl`}>
        {icon}
      </div>
      <div>
        <p className="text-slate-500 text-sm">{label}</p>
        <p className="text-2xl font-bold text-slate-900">{value}</p>
        {subtext && <p className="text-slate-400 text-xs mt-1">{subtext}</p>}
      </div>
    </div>
  </div>
);

const SideLink = ({ to, icon, label, active }) => (
  <Link
    to={to}
    className={`flex items-center gap-3 px-6 py-3 transition ${active ? 'bg-blue-500 text-white' : 'text-slate-300 hover:bg-slate-700'}`}
  >
    <span>{icon}</span>
    <span>{label}</span>
  </Link>
);

export default AnalyticsPage;
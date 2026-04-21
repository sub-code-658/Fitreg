import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { API_URL } from '../config';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalTrainers: 0,
    activeWorkouts: 0,
    totalProgress: 0,
    growthPercent: 0,
    activeUsersLast30Days: 0,
    activePercentage: 0,
    avgBMI: 0,
    avgCaloriesBurned: 0,
    totalWorkoutsCompleted: 0
  });
  const [growthData, setGrowthData] = useState([]);
  const [recentUsers, setRecentUsers] = useState([]);
  const [analyticsOverview, setAnalyticsOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('7d');

  const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');
  const token = localStorage.getItem('adminToken');

  useEffect(() => {
    fetchDashboardData();
  }, [timeRange]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };

      const [statsRes, growthRes, usersRes, analyticsRes] = await Promise.all([
        axios.get(`${API_URL}/admin/stats`, { headers }),
        axios.get(`${API_URL}/admin/user-growth`, { headers }),
        axios.get(`${API_URL}/admin/users?limit=5`, { headers }),
        axios.get(`${API_URL}/admin/analytics/overview`, { headers })
      ]);

      setStats(statsRes.data);
      setGrowthData(growthRes.data);
      setRecentUsers(usersRes.data.users || []);
      setAnalyticsOverview(analyticsRes.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    navigate('/login');
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  const getTimeRangeLabel = () => {
    switch (timeRange) {
      case '7d': return 'Last 7 Days';
      case '30d': return 'Last 30 Days';
      case '90d': return 'Last 90 Days';
      default: return 'Last 7 Days';
    }
  };

  const statCards = [
    { label: 'Total Users', value: stats.totalUsers, icon: '👥', color: 'blue', subtext: `${stats.activePercentage}% active` },
    { label: 'Total Trainers', value: stats.totalTrainers, icon: '💪', color: 'green', subtext: 'certified' },
    { label: 'Active Workouts', value: stats.activeWorkouts, icon: '🏋️', color: 'purple', subtext: 'this week' },
    { label: 'Progress Logs', value: stats.totalProgress, icon: '📊', color: 'orange', subtext: 'total entries' }
  ];

  const analyticsCards = [
    { label: 'Avg BMI', value: analyticsOverview?.avgBMI || 0, icon: '⚖️', color: 'blue' },
    { label: 'Avg Calories/Day', value: analyticsOverview?.avgCaloriesBurned || 0, icon: '🔥', color: 'red' },
    { label: 'Workouts Done', value: analyticsOverview?.totalWorkoutsCompleted || 0, icon: '✅', color: 'green' },
    { label: 'Active Users', value: stats.activeUsersLast30Days || 0, icon: '🎯', color: 'purple' }
  ];

  const pieData = [
    { name: 'Users', value: stats.totalUsers },
    { name: 'Trainers', value: stats.totalTrainers },
    { name: 'Admins', value: stats.totalAdmins || 0 }
  ].filter(d => d.value > 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-slate-500">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="w-64 bg-sidebar text-white fixed h-full">
        <div className="p-6">
          <h1 className="text-2xl font-bold">FIT-REG</h1>
          <p className="text-slate-400 text-sm">Admin Dashboard</p>
        </div>
        <nav className="mt-6">
          <NavLink to="/dashboard" icon="📊" label="Dashboard" active />
          <NavLink to="/users" icon="👥" label="Users" />
          <NavLink to="/trainers" icon="💪" label="Trainers" />
          <NavLink to="/workouts" icon="🏋️" label="Workouts" />
          <NavLink to="/analytics" icon="📈" label="Analytics" />
          <NavLink to="/progress" icon="📋" label="Progress Log" />
        </nav>
      </aside>

      <main className="ml-64 flex-1 p-8">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{getGreeting()}, {adminUser.name || 'Admin'}</h2>
            <p className="text-slate-500">Here's your platform overview</p>
          </div>
          <div className="flex items-center gap-4">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="px-4 py-2 border border-slate-300 rounded-lg bg-white text-slate-700 focus:ring-2 focus:ring-blue-500"
            >
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
            </select>
            <button onClick={handleLogout} className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition flex items-center gap-2">
              <span>🚪</span> Logout
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((card) => (
            <div key={card.label} className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-500 text-sm">{card.label}</p>
                  <p className="text-3xl font-bold text-slate-900 mt-1">{card.value}</p>
                  <p className="text-slate-400 text-xs mt-1">{card.subtext}</p>
                </div>
                <div className={`w-12 h-12 rounded-xl bg-${card.color}-100 flex items-center justify-center text-2xl`}>
                  {card.icon}
                </div>
              </div>
              {card.growth !== null && card.growth !== 0 && (
                <span className={`inline-block mt-2 text-xs font-medium px-2 py-1 rounded ${card.growth > 0 ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                  {card.growth > 0 ? '+' : ''}{card.growth}% vs last period
                </span>
              )}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6 lg:col-span-2">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-slate-900">User Growth {getTimeRangeLabel()}</h3>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 text-sm text-slate-500">
                  <span className="w-3 h-3 rounded-full bg-blue-500"></span> Users
                </span>
              </div>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={growthData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={12} tickFormatter={(val) => val.split('-').slice(1).join('/')} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }}
                    labelFormatter={(label) => `Date: ${label}`}
                  />
                  <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={3} dot={{ fill: '#3b82f6', strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">User Distribution</h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={70}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-4 mt-2">
              {pieData.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-2 text-sm">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                  <span className="text-slate-600">{entry.name}: {entry.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {analyticsCards.map((card) => (
            <div key={card.label} className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg bg-${card.color}-100 flex items-center justify-center text-xl`}>
                  {card.icon}
                </div>
                <div>
                  <p className="text-slate-500 text-sm">{card.label}</p>
                  <p className="text-2xl font-bold text-slate-900">{card.value}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {analyticsOverview?.weightProgress && analyticsOverview.weightProgress.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Weight Trend (30 Days)</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analyticsOverview.weightProgress}>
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
                  <Bar dataKey="weight" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-slate-900">Recent Users</h3>
            <Link to="/users" className="text-blue-500 hover:text-blue-600 text-sm font-medium flex items-center gap-1">
              View All <span>→</span>
            </Link>
          </div>
          <table className="w-full">
            <thead>
              <tr className="text-left text-slate-500 text-sm border-b">
                <th className="pb-3 font-medium">Name</th>
                <th className="pb-3 font-medium">Email</th>
                <th className="pb-3 font-medium">BMI</th>
                <th className="pb-3 font-medium">Fitness Level</th>
                <th className="pb-3 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody>
              {recentUsers.map((user) => (
                <tr key={user._id} className="border-b last:border-0 hover:bg-slate-50">
                  <td className="py-3 text-slate-900 font-medium">{user.name}</td>
                  <td className="py-3 text-slate-600">{user.email}</td>
                  <td className="py-3">
                    <span className={`font-medium ${
                      (user.bmi || 0) < 18.5 ? 'text-yellow-600' :
                      (user.bmi || 0) < 25 ? 'text-green-600' :
                      (user.bmi || 0) < 30 ? 'text-orange-600' : 'text-red-600'
                    }`}>
                      {user.bmi || 'N/A'}
                    </span>
                  </td>
                  <td className="py-3">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full capitalize ${
                      user.fitnessData?.fitnessLevel === 'beginner' ? 'bg-green-100 text-green-600' :
                      user.fitnessData?.fitnessLevel === 'intermediate' ? 'bg-blue-100 text-blue-600' :
                      'bg-purple-100 text-purple-600'
                    }`}>
                      {user.fitnessData?.fitnessLevel || 'N/A'}
                    </span>
                  </td>
                  <td className="py-3 text-slate-600">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
              {recentUsers.length === 0 && (
                <tr>
                  <td colSpan="5" className="py-6 text-center text-slate-500">No users found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
};

const NavLink = ({ to, icon, label, active }) => (
  <Link
    to={to}
    className={`flex items-center gap-3 px-6 py-3 transition ${active ? 'bg-blue-500 text-white' : 'text-slate-300 hover:bg-slate-700'}`}
  >
    <span>{icon}</span>
    <span>{label}</span>
  </Link>
);

export default AdminDashboard;
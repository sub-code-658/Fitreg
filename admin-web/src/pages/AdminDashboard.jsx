import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { API_URL } from '../config';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalTrainers: 0,
    activeWorkouts: 0,
    totalProgress: 0,
    growthPercent: 0
  });
  const [growthData, setGrowthData] = useState([]);
  const [recentUsers, setRecentUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');
  const token = localStorage.getItem('adminToken');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [statsRes, growthRes, usersRes] = await Promise.all([
        axios.get(`${API_URL}/admin/stats`, { headers }),
        axios.get(`${API_URL}/admin/user-growth`, { headers }),
        axios.get(`${API_URL}/admin/users?limit=5`, { headers })
      ]);

      setStats(statsRes.data);
      setGrowthData(growthRes.data);
      setRecentUsers(usersRes.data.users || []);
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

  const statCards = [
    { label: 'Total Users', value: stats.totalUsers, growth: stats.growthPercent, color: 'blue' },
    { label: 'Total Trainers', value: stats.totalTrainers, growth: null, color: 'green' },
    { label: 'Active Workouts', value: stats.activeWorkouts, growth: null, color: 'purple' },
    { label: 'Progress Logs', value: stats.totalProgress, growth: null, color: 'orange' }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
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
        </nav>
      </aside>

      <main className="ml-64 flex-1 p-8">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{getGreeting()}, {adminUser.name || 'Admin'}</h2>
            <p className="text-slate-500">Here's your platform overview</p>
          </div>
          <button onClick={handleLogout} className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition">
            Logout
          </button>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((card) => (
            <div key={card.label} className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-slate-500 text-sm">{card.label}</p>
                  <p className="text-3xl font-bold text-slate-900 mt-1">{card.value}</p>
                </div>
                {card.growth !== null && card.growth !== 0 && (
                  <span className={`text-sm font-medium px-2 py-1 rounded ${card.growth > 0 ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                    {card.growth > 0 ? '+' : ''}{card.growth}%
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">User Growth (Last 7 Days)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={growthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} dot={{ fill: '#3b82f6' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-slate-900">Recent Users</h3>
            <Link to="/users" className="text-blue-500 hover:text-blue-600 text-sm font-medium">View All</Link>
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
                <tr key={user._id} className="border-b last:border-0">
                  <td className="py-3 text-slate-900">{user.name}</td>
                  <td className="py-3 text-slate-600">{user.email}</td>
                  <td className="py-3 text-slate-600">{user.bmi || 'N/A'}</td>
                  <td className="py-3">
                    <span className="px-2 py-1 bg-blue-100 text-blue-600 text-xs font-medium rounded-full capitalize">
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

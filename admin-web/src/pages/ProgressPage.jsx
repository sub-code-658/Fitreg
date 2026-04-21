import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { API_URL } from '../config';

const ProgressPage = () => {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedEntry, setSelectedEntry] = useState(null);

  const token = localStorage.getItem('adminToken');

  useEffect(() => {
    fetchProgress();
  }, [page]);

  const fetchProgress = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      const response = await axios.get(`${API_URL}/admin/progress/all`, {
        headers,
        params: { page, limit: 20 }
      });
      setEntries(response.data.entries || []);
      setTotalPages(response.data.pagination?.pages || 1);
    } catch (error) {
      console.error('Error fetching progress:', error);
    } finally {
      setLoading(false);
    }
  };

  const getChartData = () => {
    return entries.slice(0, 10).map(entry => ({
      date: new Date(entry.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      weight: entry.weight,
      calories: entry.caloriesBurned,
      workouts: entry.workoutsCompleted
    })).reverse();
  };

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
          <SideLink to="/analytics" icon="📈" label="Analytics" />
          <SideLink to="/progress" icon="📋" label="Progress Log" active />
        </nav>
      </aside>

      <main className="ml-64 flex-1 p-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Progress Log</h2>
            <p className="text-slate-500">All user progress entries</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => window.print()}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg flex items-center gap-2"
            >
              📥 Export
            </button>
          </div>
        </div>

        {entries.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Progress Overview (Latest 10)</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={getChartData()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                  <YAxis yAxisId="left" stroke="#64748b" fontSize={12} />
                  <YAxis yAxisId="right" orientation="right" stroke="#64748b" fontSize={12} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                  <Legend />
                  <Line yAxisId="left" type="monotone" dataKey="weight" stroke="#3b82f6" strokeWidth={2} dot={{ fill: '#3b82f6' }} name="Weight (kg)" />
                  <Line yAxisId="right" type="monotone" dataKey="calories" stroke="#f59e0b" strokeWidth={2} dot={{ fill: '#f59e0b' }} name="Calories" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-6 py-4 text-slate-600 font-medium">User</th>
                <th className="text-left px-6 py-4 text-slate-600 font-medium">Date</th>
                <th className="text-left px-6 py-4 text-slate-600 font-medium">Weight</th>
                <th className="text-left px-6 py-4 text-slate-600 font-medium">BMI</th>
                <th className="text-left px-6 py-4 text-slate-600 font-medium">Workouts</th>
                <th className="text-left px-6 py-4 text-slate-600 font-medium">Calories</th>
                <th className="text-left px-6 py-4 text-slate-600 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry._id} className="border-t hover:bg-slate-50">
                  <td className="px-6 py-4">
                    <div>
                      <p className="text-slate-900 font-medium">{entry.userId?.name || 'Unknown'}</p>
                      <p className="text-slate-500 text-sm">{entry.userId?.email || ''}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600">
                    {new Date(entry.date).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-slate-900 font-medium">{entry.weight} kg</td>
                  <td className="px-6 py-4 text-slate-600">{entry.bmi || 'N/A'}</td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 bg-green-100 text-green-600 text-xs font-medium rounded-full">
                      {entry.workoutsCompleted}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-orange-500 font-medium">
                    🔥 {entry.caloriesBurned}
                  </td>
                  <td className="px-6 py-4 text-slate-500 text-sm max-w-xs truncate">
                    {entry.notes || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {loading && (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            </div>
          )}

          {entries.length === 0 && !loading && (
            <div className="text-center py-12">
              <p className="text-slate-500">No progress entries found</p>
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex justify-center gap-2 mt-6">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-4 py-2 border border-slate-300 rounded-lg disabled:opacity-50 hover:bg-slate-50"
            >
              Previous
            </button>
            <span className="px-4 py-2 text-slate-600">Page {page} of {totalPages}</span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-4 py-2 border border-slate-300 rounded-lg disabled:opacity-50 hover:bg-slate-50"
            >
              Next
            </button>
          </div>
        )}
      </main>
    </div>
  );
};

const SideLink = ({ to, icon, label, active }) => (
  <Link
    to={to}
    className={`flex items-center gap-3 px-6 py-3 transition ${active ? 'bg-blue-500 text-white' : 'text-slate-300 hover:bg-slate-700'}`}
  >
    <span>{icon}</span>
    <span>{label}</span>
  </Link>
);

export default ProgressPage;
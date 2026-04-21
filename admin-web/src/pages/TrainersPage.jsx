import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config';

const TrainersPage = () => {
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem('adminToken');

  useEffect(() => {
    fetchTrainers();
  }, []);

  const fetchTrainers = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      const response = await axios.get(`${API_URL}/admin/trainers`, { headers });
      setTrainers(response.data);
    } catch (error) {
      console.error('Error fetching trainers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (trainerId, newRole) => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      await axios.put(`${API_URL}/admin/users/${trainerId}`, { role: newRole }, { headers });
      fetchTrainers();
    } catch (error) {
      alert('Failed to update role');
    }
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
          <SideLink to="/trainers" icon="💪" label="Trainers" active />
          <SideLink to="/workouts" icon="🏋️" label="Workouts" />
        </nav>
      </aside>

      <main className="ml-64 flex-1 p-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-slate-900">Trainers Management</h2>
          <span className="bg-blue-100 text-blue-600 px-3 py-1 rounded-full text-sm font-medium">
            {trainers.length} Trainers
          </span>
        </div>

        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-6 py-4 text-slate-600 font-medium">Name</th>
                <th className="text-left px-6 py-4 text-slate-600 font-medium">Email</th>
                <th className="text-left px-6 py-4 text-slate-600 font-medium">BMI</th>
                <th className="text-left px-6 py-4 text-slate-600 font-medium">Role</th>
                <th className="text-left px-6 py-4 text-slate-600 font-medium">Joined</th>
                <th className="text-left px-6 py-4 text-slate-600 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {trainers.map((trainer) => (
                <tr key={trainer._id} className="border-t hover:bg-slate-50">
                  <td className="px-6 py-4 text-slate-900 font-medium">{trainer.name}</td>
                  <td className="px-6 py-4 text-slate-600">{trainer.email}</td>
                  <td className="px-6 py-4 text-slate-600">{trainer.bmi || 'N/A'}</td>
                  <td className="px-6 py-4">
                    <select
                      value={trainer.role}
                      onChange={(e) => handleRoleChange(trainer._id, e.target.value)}
                      className="border border-slate-300 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="user">User</option>
                      <option value="trainer">Trainer</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="px-6 py-4 text-slate-600">
                    {new Date(trainer.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4">
                    <button className="text-blue-500 hover:text-blue-600 text-sm font-medium">
                      View Profile
                    </button>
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

          {trainers.length === 0 && !loading && (
            <div className="text-center py-12">
              <p className="text-slate-500">No trainers found</p>
              <p className="text-slate-400 text-sm mt-1">Promote users to trainer role to see them here</p>
            </div>
          )}
        </div>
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

export default TrainersPage;

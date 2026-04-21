import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config';

const UsersPage = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);

  const token = localStorage.getItem('adminToken');

  useEffect(() => {
    fetchUsers();
  }, [page, search]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      const response = await axios.get(`${API_URL}/admin/users`, {
        headers,
        params: { page, limit: 10, search }
      });
      setUsers(response.data.users);
      setTotalPages(response.data.pagination.pages);
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchUsers();
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      await axios.put(`${API_URL}/admin/users/${userId}`, { role: newRole }, { headers });
      fetchUsers();
    } catch (error) {
      alert('Failed to update role');
    }
  };

  const handleDelete = async (userId) => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      await axios.delete(`${API_URL}/admin/users/${userId}`, { headers });
      setShowDeleteConfirm(false);
      setUserToDelete(null);
      fetchUsers();
    } catch (error) {
      alert('Failed to delete user');
    }
  };

  const viewUserDetails = async (userId) => {
    try {
      const user = users.find(u => u._id === userId);
      setSelectedUser(user);
      setShowModal(true);
    } catch (error) {
      console.error('Error viewing user details:', error);
    }
  };

  const getBMILabel = (bmi) => {
    if (!bmi) return 'N/A';
    if (bmi < 18.5) return { label: 'Underweight', color: 'yellow' };
    if (bmi < 25) return { label: 'Normal', color: 'green' };
    if (bmi < 30) return { label: 'Overweight', color: 'orange' };
    return { label: 'Obese', color: 'red' };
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
          <SideLink to="/users" icon="👥" label="Users" active />
          <SideLink to="/trainers" icon="💪" label="Trainers" />
          <SideLink to="/workouts" icon="🏋️" label="Workouts" />
        </nav>
      </aside>

      <main className="ml-64 flex-1 p-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-slate-900">Users Management</h2>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <form onSubmit={handleSearch} className="flex gap-4">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email..."
              className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
            <button type="submit" className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg transition">
              Search
            </button>
          </form>
        </div>

        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-6 py-4 text-slate-600 font-medium">Name</th>
                <th className="text-left px-6 py-4 text-slate-600 font-medium">Email</th>
                <th className="text-left px-6 py-4 text-slate-600 font-medium">BMI</th>
                <th className="text-left px-6 py-4 text-slate-600 font-medium">Role</th>
                <th className="text-left px-6 py-4 text-slate-600 font-medium">Status</th>
                <th className="text-left px-6 py-4 text-slate-600 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const bmiInfo = getBMILabel(user.bmi);
                return (
                  <tr key={user._id} className="border-t hover:bg-slate-50">
                    <td className="px-6 py-4 text-slate-900 font-medium">{user.name}</td>
                    <td className="px-6 py-4 text-slate-600">{user.email}</td>
                    <td className="px-6 py-4">
                      <span className={`text-${bmiInfo.color}-600 font-medium`}>
                        {user.bmi || 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <select
                        value={user.role}
                        onChange={(e) => handleRoleChange(user._id, e.target.value)}
                        className="border border-slate-300 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="user">User</option>
                        <option value="trainer">Trainer</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-green-100 text-green-600 text-xs font-medium rounded-full">
                        Active
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => viewUserDetails(user._id)}
                          className="text-blue-500 hover:text-blue-600 text-sm font-medium"
                        >
                          View
                        </button>
                        <button
                          onClick={() => {
                            setUserToDelete(user);
                            setShowDeleteConfirm(true);
                          }}
                          className="text-red-500 hover:text-red-600 text-sm font-medium"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {loading && (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            </div>
          )}

          {users.length === 0 && !loading && (
            <div className="text-center py-8 text-slate-500">No users found</div>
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

      {showModal && selectedUser && (
        <Modal onClose={() => setShowModal(false)}>
          <h3 className="text-xl font-bold text-slate-900 mb-4">User Details</h3>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-slate-500 text-sm">Name</p>
                <p className="text-slate-900 font-medium">{selectedUser.name}</p>
              </div>
              <div>
                <p className="text-slate-500 text-sm">Email</p>
                <p className="text-slate-900 font-medium">{selectedUser.email}</p>
              </div>
              <div>
                <p className="text-slate-500 text-sm">BMI</p>
                <p className="text-slate-900 font-medium">{selectedUser.bmi || 'N/A'}</p>
              </div>
              <div>
                <p className="text-slate-500 text-sm">Body Fat %</p>
                <p className="text-slate-900 font-medium">{selectedUser.bodyFatPercentage || 'N/A'}%</p>
              </div>
              <div>
                <p className="text-slate-500 text-sm">Height</p>
                <p className="text-slate-900 font-medium">{selectedUser.fitnessData?.height || 'N/A'} cm</p>
              </div>
              <div>
                <p className="text-slate-500 text-sm">Weight</p>
                <p className="text-slate-900 font-medium">{selectedUser.fitnessData?.weight || 'N/A'} kg</p>
              </div>
              <div>
                <p className="text-slate-500 text-sm">Age</p>
                <p className="text-slate-900 font-medium">{selectedUser.fitnessData?.age || 'N/A'}</p>
              </div>
              <div>
                <p className="text-slate-500 text-sm">Fitness Level</p>
                <p className="text-slate-900 font-medium capitalize">{selectedUser.fitnessData?.fitnessLevel || 'N/A'}</p>
              </div>
              <div>
                <p className="text-slate-500 text-sm">Goal</p>
                <p className="text-slate-900 font-medium capitalize">{selectedUser.fitnessData?.goal?.replace('_', ' ') || 'N/A'}</p>
              </div>
              <div>
                <p className="text-slate-500 text-sm">Joined</p>
                <p className="text-slate-900 font-medium">{new Date(selectedUser.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {showDeleteConfirm && userToDelete && (
        <Modal onClose={() => setShowDeleteConfirm(false)}>
          <h3 className="text-xl font-bold text-slate-900 mb-4">Confirm Delete</h3>
          <p className="text-slate-600 mb-6">Are you sure you want to delete user "{userToDelete.name}"? This action cannot be undone.</p>
          <div className="flex gap-3 justify-end">
            <button
              onClick={() => setShowDeleteConfirm(false)}
              className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              onClick={() => handleDelete(userToDelete._id)}
              className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg"
            >
              Delete
            </button>
          </div>
        </Modal>
      )}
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

const Modal = ({ children, onClose }) => (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
    <div className="bg-white rounded-xl p-6 w-full max-w-lg mx-4 max-h-[80vh] overflow-y-auto">
      {children}
    </div>
  </div>
);

export default UsersPage;

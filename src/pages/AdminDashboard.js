import React, { useEffect, useState } from 'react';
import { getAllUsers, deleteUser, updateUserRole, getAdminStats } from '../lib/api';
import { getToken } from '../lib/auth';
import { Link, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import AdminQuiz from './AdminQuiz';
import AdminCourses from './AdminCourses';
import Payments from './Payments';

const sidebarItems = [
  { label: 'Dashboard', path: '/admin', icon: '📊' },
  { label: 'Users', path: '/admin/users', icon: '👤' },
  { label: 'Courses', path: '/admin/courses', icon: '📚' },
  { label: 'Quiz', path: '/admin/quiz', icon: '📝' },
  { label: 'Payments', path: '/admin/payments', icon: '💳' },
];

const Sidebar = () => {
  const location = useLocation();
  return (
    <aside className="admin-sidebar">
      {sidebarItems.map(item => (
        <Link
          key={item.path}
          to={item.path}
          className={`sidebar-item ${location.pathname === item.path ? 'active' : ''}`}
        >
          <span className="sidebar-icon">{item.icon}</span>
          {item.label}
        </Link>
      ))}
    </aside>
  );
};

const DashboardContent = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalCourses: 0,
    totalRevenue: 0,
    totalEnrollments: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const token = getToken();
        const data = await getAdminStats(token);
        setStats(data);
      } catch (err) {
        console.error('Error fetching dashboard stats:', err);
        setError('Failed to load dashboard statistics');
      } finally {
        setLoading(false);
      }
    };
    
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="admin-content">
        <div className="loading-container">
          <div className="spinner spinner-lg"></div>
          <p className="loading-text">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-content">
        <div className="error-message">{error}</div>
      </div>
    );
  }

  return (
    <div className="admin-content">
      <div className="admin-header">
        <h2 className="admin-title">Dashboard</h2>
      </div>
      
      <div className="grid grid-2">
        <div className="card">
          <h3 style={{ marginBottom: '16px', fontSize: '18px', color: 'var(--gray-700)' }}>👤 Total Users</h3>
          <p style={{ fontSize: '36px', fontWeight: '700', color: 'var(--primary)', margin: '0' }}>{stats.totalUsers}</p>
        </div>
        
        <div className="card">
          <h3 style={{ marginBottom: '16px', fontSize: '18px', color: 'var(--gray-700)' }}>📚 Total Courses</h3>
          <p style={{ fontSize: '36px', fontWeight: '700', color: 'var(--success)', margin: '0' }}>{stats.totalCourses}</p>
        </div>
        
        <div className="card">
          <h3 style={{ marginBottom: '16px', fontSize: '18px', color: 'var(--gray-700)' }}>💰 Total Revenue</h3>
          <p style={{ fontSize: '36px', fontWeight: '700', color: 'var(--warning)', margin: '0' }}>
            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(stats.totalRevenue)}
          </p>
        </div>
        
        <div className="card">
          <h3 style={{ marginBottom: '16px', fontSize: '18px', color: 'var(--gray-700)' }}>🎓 Total Enrollments</h3>
          <p style={{ fontSize: '36px', fontWeight: '700', color: 'var(--info)', margin: '0' }}>{stats.totalEnrollments}</p>
        </div>
      </div>
      
      <div className="card" style={{ marginTop: '32px' }}>
        <h3 style={{ marginBottom: '16px' }}>Recent Activity</h3>
        <p style={{ color: 'var(--gray-600)' }}>Recent activities and logs will be displayed here...</p>
      </div>
    </div>
  );
};

const UsersContent = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const token = getToken();

  useEffect(() => {
    setLoading(true);
    getAllUsers(token)
      .then(data => {
        setUsers(data);
        setLoading(false);
      })
      .catch(err => {
        setError('Không lấy được danh sách user');
        setLoading(false);
      });
  }, [token]);

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc muốn xóa user này?')) return;
    try {
      await deleteUser(id, token);
      setUsers(users.filter(u => u.id !== id));
    } catch {
      alert('Xóa user thất bại');
    }
  };

  const handleRole = async (id, role) => {
    const newRole = role === 'ADMIN' ? 'USER' : 'ADMIN';
    try {
      await updateUserRole(id, newRole, token);
      setUsers(users.map(u => u.id === id ? { ...u, role: newRole } : u));
    } catch {
      alert('Cập nhật quyền thất bại');
    }
  };

  return (
    <div className="admin-content">
        <div className="admin-header">
            <h2 className="admin-title">Users</h2>
            <button className="btn btn-primary">Add User</button>
        </div>
      {loading ? <div>Đang tải...</div> : error ? <div className="error-message">{error}</div> : (
        <div className="card">
            <table className="admin-table">
            <thead>
                <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                {users.map(u => (
                <tr key={u.id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td><span className={`badge ${u.role === 'ADMIN' ? 'badge-primary' : 'badge-secondary'}`}>{u.role}</span></td>
                    <td>
                    <button className="btn btn-sm btn-warning">Edit</button>
                    <button className="btn btn-sm btn-danger" onClick={() => handleDelete(u.id)}>Delete</button>
                    <button className="btn btn-sm btn-info" onClick={() => handleRole(u.id, u.role)}>
                        {u.role === 'ADMIN' ? 'Set as User' : 'Set as Admin'}
                    </button>
                    </td>
                </tr>
                ))}
            </tbody>
            </table>
        </div>
      )}
    </div>
  );
};


const AdminDashboard = () => {
  return (
    <div className="admin-dashboard">
      <Sidebar />
      <main className="admin-main">
        <Routes>
          <Route path="/" element={<DashboardContent />} />
          <Route path="users" element={<UsersContent />} />
          <Route path="courses" element={<AdminCourses />} />
          <Route path="quiz" element={<AdminQuiz />} />
          <Route path="payments" element={<Payments />} />
          {/* Redirect from old dashboard paths */}
          <Route path="dashboard" element={<Navigate to="/admin" replace />} />
          <Route path="dashboard/users" element={<Navigate to="/admin/users" replace />} />
          <Route path="dashboard/courses" element={<Navigate to="/admin/courses" replace />} />
          <Route path="dashboard/quiz" element={<Navigate to="/admin/quiz" replace />} />
          <Route path="dashboard/payments" element={<Navigate to="/admin/payments" replace />} />
        </Routes>
      </main>
    </div>
  );
};

export default AdminDashboard;

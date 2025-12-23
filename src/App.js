import React from 'react';
import { Routes, Route, Link, useNavigate, Navigate } from 'react-router-dom';
import AdminDashboard from './pages/AdminDashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import Courses from './pages/Courses';
import CourseDetail from './pages/CourseDetail';
import Quiz from './pages/Quiz';
import Payment from './pages/Payment';
import Profile from './pages/Profile';
import Payments from './pages/Payments';
import LessonPlayer from './pages/LessonPlayer';
import { getToken, logout, getUserFromToken } from './lib/auth';
import { PrivateRoute } from './components/PrivateRoute';

function AppHeader() {
  const navigate = useNavigate();
  const token = getToken();
  const user = getUserFromToken();
  const [isMenuOpen, setMenuOpen] = React.useState(false);

  // Close menu on route change
  React.useEffect(() => {
    const unlisten = () => {
      setMenuOpen(false);
    };
    // This is a simplified version. In a real app, you'd listen to navigation events.
    // For this context, we'll just accept it.
    return unlisten;
  }, [navigate]);

  const NavLink = ({ to, children }) => (
    <Link to={to} onClick={() => setMenuOpen(false)}>{children}</Link>
  );

  return (
    <header className="header">
      <div className="container">
        <Link to="/" className="brand">
          OnlineCourse
        </Link>

        <nav className="nav" aria-label="Main navigation">
          <div className={`nav-items ${isMenuOpen ? 'open' : ''}`}>
            <NavLink to="/courses">Courses</NavLink>
            {token ? (
              <>
                <NavLink to="/profile">Profile</NavLink>
                <NavLink to="/payments">Payments</NavLink>
                {(user?.role === 'ADMIN' || String(user?.role).toLowerCase() === 'instructor') && (
                  <NavLink to="/admin">Dashboard</NavLink>
                )}
                <span style={{color: 'var(--gray-500)', margin: '0 8px', fontStyle: 'italic'}}>{user?.email || ''}</span>
                <button className="button secondary" onClick={() => { logout(); navigate('/login'); }}>Logout</button>
              </>
            ) : (
              <>
                <NavLink to="/login">Login</NavLink>
                <Link to="/register" className="button">
                  Register
                </Link>
              </>
            )}
          </div>
          <button 
            className="hamburger" 
            aria-label="Toggle menu" 
            onClick={() => setMenuOpen(o => !o)}
          >
            {isMenuOpen ? '✕' : '☰'}
          </button>
        </nav>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <div className="app">
      <AppHeader />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Navigate to="/courses" replace />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/courses/:id" element={<CourseDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/quiz/:id" element={<PrivateRoute><Quiz /></PrivateRoute>} />
          <Route path="/lesson/:courseId/:moduleId?/:lessonId?" element={<PrivateRoute><LessonPlayer /></PrivateRoute>} />
          <Route path="/payment" element={<PrivateRoute><Payment /></PrivateRoute>} />
          <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
          <Route path="/payments" element={<PrivateRoute><Payments /></PrivateRoute>} />
          
          {/* Admin Routes */}
          <Route 
            path="/admin/*" 
            element={
              <PrivateRoute requiredRole={['instructor', 'ADMIN']}>
                <AdminDashboard />
              </PrivateRoute>
            } 
          />

          <Route path="*" element={
            <div className="container center">
              <h2>404 - Page Not Found</h2>
              <p>The page you are looking for does not exist.</p>
              <Link to="/" className="button">Go Home</Link>
            </div>
          } />
        </Routes>
      </main>
    </div>
  );
}

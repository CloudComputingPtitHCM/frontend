import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getCourses, checkout, enrollCourse } from '../lib/api';
import { getToken, getUserFromToken } from '../lib/auth';
import { LoadingSpinner, ErrorMessage, SuccessMessage } from '../components/UIComponents';

export default function Courses() {
  const [courses, setCourses] = useState([]);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const token = getToken();
        const data = await getCourses(token);
        setCourses(data || []);
      } catch (err) {
        setError(err.message);
      }
      finally { setLoading(false); }
    }
    load();
  }, []);

  const navigate = useNavigate();

  async function handleEnroll(courseId) {
    const token = getToken();
    if (!token) {
      navigate('/login');
      return;
    }
    try {
      setLoading(true);
      setError(null);
      setSuccess(null);
      const user = getUserFromToken();
      // if course is free, call enroll directly
      const c = courses.find(x => String(x.id) === String(courseId));
      if (c && (c.price === null || c.price === undefined || Number(c.price) <= 0)) {
        // enroll directly
        const userId = user?.sub || localStorage.getItem('userId');
        await enrollCourse(userId, courseId, token);
        setSuccess('Enrolled successfully! Redirecting to course...');
        setTimeout(() => navigate(`/courses/${courseId}`), 1500);
        return;
      }
      const res = await checkout(courseId, token);
      // navigate to payment page with response
      navigate('/payment', { state: { courseId, res } });
    } catch (err) {
      setError(err.message);
    } finally { setLoading(false); }
  }

  const filtered = courses.filter(c => c.title && c.title.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="container main-content">
      <div className="page-header">
        <h2>Explore Courses</h2>
        <div className="search-bar">
          <input 
            className="form-control" 
            placeholder="Search courses..." 
            value={query} 
            onChange={e=>setQuery(e.target.value)} 
          />
        </div>
      </div>

      <ErrorMessage error={error} onDismiss={() => setError(null)} />
      <SuccessMessage message={success} onDismiss={() => setSuccess(null)} />

      {loading ? <LoadingSpinner text="Loading courses..." /> : (
        filtered.length === 0 ? (
          <div className="card card-empty">
            <h3>No Courses Found</h3>
            <p className="muted">There are no courses matching your search. Try a different keyword.</p>
          </div>
        ) : (
          <div className="grid">
            {filtered.map(c => (
              <div className="course" key={c.id}>
                <Link to={`/courses/${c.id}`} className="course-link">
                  <img
                    className="thumb"
                    src={c.thumbnail && c.thumbnail.length > 0 ? c.thumbnail : 'https://i.imgur.com/Ndd0L6Q.png'}
                    alt={c.title || 'Course thumbnail'}
                  />
                  <div className="course-content">
                    <h3>{c.title}</h3>
                    <p className="muted">{c.description}</p>
                  </div>
                </Link>
                <div className="meta">
                  <div className="price">
                    {(c.price !== undefined && c.price !== null && Number(c.price) > 0) 
                      ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(c.price) 
                      : 'Free'}
                  </div>
                  <div className="actions">
                    <button className="btn btn-primary" onClick={() => handleEnroll(c.id)} disabled={loading}>
                      Enroll
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}

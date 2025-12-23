import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getCourse, checkout, enrollCourse, getEnrolledUsers, getMyEnrolledCourses, getQuizzesByCourse, getCourseModules, getCourseLessons } from '../lib/api';
import { getToken, getUserFromToken } from '../lib/auth';
import { LoadingSpinner, ErrorMessage } from '../components/UIComponents';

export default function CourseDetail() {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [modules, setModules] = useState([]);
  const [moduleLessons, setModuleLessons] = useState({});
  const [expandedModules, setExpandedModules] = useState({});
  const [quizzes, setQuizzes] = useState([]);
  const [error, setError] = useState(null);
  const [enrolled, setEnrolled] = useState(false);
  const [enrolledUsers, setEnrolledUsers] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      try {
        const token = getToken();
        const data = await getCourse(id, token);
        setCourse(data);
        
        try {
          const modulesData = await getCourseModules(id, token);
          setModules(Array.isArray(modulesData) ? modulesData.sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0)) : []);
        } catch (moduleErr) {
          console.warn('Unable to load modules:', moduleErr.message);
          setModules([]);
        }
        
        try {
          const quizData = await getQuizzesByCourse(id, token);
          setQuizzes(Array.isArray(quizData) ? quizData : []);
        } catch (quizErr) {
          console.warn('Unable to load quizzes:', quizErr.message);
          setQuizzes([]);
        }
        
        const user = getUserFromToken();
        if (user) {
          const role = (user.role || localStorage.getItem('role') || '').toString().toLowerCase();
          // Students and instructors are considered "enrolled" for viewing purposes
          if (role === 'student' || role === 'instructor') {
            try {
              const my = await getMyEnrolledCourses(token);
              const arr = Array.isArray(my) ? my : Object.values(my || []);
              const found = arr.find(c => String(c.id) === String(id));
              if (found) {
                setEnrolled(true);
              }
            } catch (e) { /* ignore */ }
          } 
          
          if (role === 'instructor') {
             try {
              const list = await getEnrolledUsers(id, token);
              setEnrolledUsers(Array.isArray(list) ? list : Object.values(list || []));
              setEnrolled(true); // Instructors can always see content
            } catch (e) { /* ignore */ }
          }
        }
      } catch (err) {
        setError(err.message);
      }
    }
    load();
  }, [id]);

  async function toggleModule(moduleId) {
    const isExpanded = expandedModules[moduleId];
    setExpandedModules(prev => ({ ...prev, [moduleId]: !isExpanded }));
    
    if (!isExpanded && enrolled && !moduleLessons[moduleId]) {
      try {
        const token = getToken();
        const lessons = await getCourseLessons(id, moduleId, token);
        setModuleLessons(prev => ({ 
          ...prev, 
          [moduleId]: Array.isArray(lessons) ? lessons.sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0)) : []
        }));
      } catch (err) {
        console.warn('Unable to load lessons:', err.message);
        setModuleLessons(prev => ({ ...prev, [moduleId]: [] }));
      }
    }
  }

  async function handleBuy() {
    try {
      const token = getToken();
      if (!token) {
        navigate('/login');
        return;
      }
      if (course.price === null || course.price === undefined || Number(course.price) <= 0) {
        const user = getUserFromToken();
        const userId = user?.sub || localStorage.getItem('userId');
        await enrollCourse(userId, id, token);
        alert('Enrolled successfully!');
        window.location.reload();
      } else {
        const orderResponse = await checkout(id, token);
        navigate('/payment', { state: { courseId: id, res: orderResponse, courseTitle: course.title, coursePrice: course.price } });
      }
    } catch (err) {
      setError(err.message);
    }
  }

  if (error) {
    return (
      <div className="container main-content">
        <ErrorMessage error={error} />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="container main-content">
        <LoadingSpinner text="Loading course details..." />
      </div>
    );
  }

  const user = getUserFromToken();
  const isInstructor = (user?.role || '').toLowerCase() === 'instructor';

  return (
    <div className="main-content">
      <div className="course-detail-header" style={{backgroundImage: `url(${course.thumbnail || 'https://i.imgur.com/Ndd0L6Q.png'})`}}>
        <div className="container">
          <h1>{course.title}</h1>
          <p>{course.description}</p>
        </div>
      </div>

      <div className="container course-detail-layout">
        <div className="course-detail-main">
          <h2>Course Content</h2>
          
          {modules.length > 0 ? (
            <div className="accordion">
              {modules.map(module => (
                <div key={module.id} className={`accordion-item ${expandedModules[module.id] ? 'expanded' : ''}`}>
                  <div className="accordion-header" onClick={() => toggleModule(module.id)}>
                    <span>{module.title}</span>
                    <span className="accordion-icon">+</span>
                  </div>
                  <div className="accordion-content">
                    {enrolled ? (
                      (moduleLessons[module.id]) ? (
                        <ul className="lesson-list">
                          {moduleLessons[module.id].map(lesson => (
                            <li key={lesson.id} className="lesson-item" onClick={() => navigate(`/lesson/${id}/${module.id}/${lesson.id}`)}>
                              <span className="lesson-icon">▶</span>
                              <span className="lesson-title">{lesson.title}</span>
                            </li>
                          ))}
                        </ul>
                      ) : <LoadingSpinner text="Loading lessons..." />
                    ) : (
                      <div className="locked-content">
                        <p>Enroll in the course to view lessons.</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="card card-empty">
                <p className="muted">No modules have been added to this course yet.</p>
            </div>
          )}

          {quizzes.length > 0 && (
            <>
              <h2 style={{marginTop: 40}}>Quizzes</h2>
              <div className="card">
                <ul className="quiz-list">
                  {quizzes.map(quiz => (
                    <li key={quiz.id} className="quiz-item">
                      <div className="quiz-info">
                        <span className="quiz-title">{quiz.title}</span>
                        <span className="quiz-duration">
                          {quiz.questions?.length || quiz.questionCount || 0} questions • {quiz.duration || 30} min
                        </span>
                      </div>
                      {enrolled ? (
                        <Link to={`/quiz/${quiz.id}`} className="btn btn-secondary">Start Quiz</Link>
                      ) : (
                        <button className="btn btn-secondary" disabled>Start Quiz</button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}

          {isInstructor && enrolledUsers.length > 0 && (
            <>
              <h2 style={{marginTop: 40}}>Enrolled Students</h2>
              <div className="card">
                <ul className="enrolled-users-list">
                  {enrolledUsers.map((email, idx) => (
                    <li key={idx}>{email}</li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>

        <aside className="course-detail-sidebar">
          <div className="card">
            <img src={course.thumbnail || 'https://i.imgur.com/Ndd0L6Q.png'} alt={course.title} className="sidebar-thumb" />
            <div className="sidebar-price">
              {(course.price !== undefined && course.price !== null && Number(course.price) > 0) 
                ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(course.price) 
                : 'Free'}
            </div>
            {enrolled ? (
              <button className="btn btn-primary btn-block" onClick={() => modules.length > 0 && toggleModule(modules[0].id)}>
                Go to Course
              </button>
            ) : (
              <button className="btn btn-primary btn-block" onClick={handleBuy}>
                Enroll Now
              </button>
            )}
            <div className="course-meta-info">
              <span><strong>Instructor:</strong> {course.instructorName || 'N/A'}</span>
              <span><strong>Modules:</strong> {modules.length}</span>
              <span><strong>Quizzes:</strong> {quizzes.length}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

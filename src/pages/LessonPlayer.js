import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getCourse, getCourseModules, getCourseLessons } from '../lib/api';
import { getToken } from '../lib/auth';

export default function LessonPlayer() {
  const { courseId, moduleId, lessonId } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [modules, setModules] = useState([]);
  const [currentModule, setCurrentModule] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [currentLesson, setCurrentLesson] = useState(null);
  const [error, setError] = useState(null);
  const videoRef = useRef(null);

  useEffect(() => {
    async function load() {
      try {
        const token = getToken();
        const courseData = await getCourse(courseId, token);
        setCourse(courseData);
        
        const modulesData = await getCourseModules(courseId, token);
        const modulesList = (Array.isArray(modulesData) ? modulesData : Object.values(modulesData || [])).sort((a, b) => a.orderIndex - b.orderIndex);
        setModules(modulesList);
        
        const currentMod = modulesList.find(m => String(m.id) === String(moduleId)) || modulesList[0];
        if (currentMod) {
          setCurrentModule(currentMod);
          const lessonsData = await getCourseLessons(courseId, currentMod.id, token);
          const lessonsList = (Array.isArray(lessonsData) ? lessonsData : Object.values(lessonsData || [])).sort((a, b) => a.orderIndex - b.orderIndex);
          setLessons(lessonsList);
          
          const currentLes = lessonsList.find(l => String(l.id) === String(lessonId)) || lessonsList[0];
          setCurrentLesson(currentLes);
        }
      } catch (err) {
        setError('Unable to load lesson. You may need to enroll in this course first.');
      }
    }
    load();
  }, [courseId, moduleId, lessonId]);

  async function handleModuleChange(mod) {
    if (mod.id === currentModule?.id) return; // Don't reload if it's the same module
    try {
      const token = getToken();
      const lessonsData = await getCourseLessons(courseId, mod.id, token);
      const lessonsList = (Array.isArray(lessonsData) ? lessonsData : Object.values(lessonsData || [])).sort((a, b) => a.orderIndex - b.orderIndex);
      setLessons(lessonsList);
      setCurrentModule(mod);
      const firstLesson = lessonsList[0];
      setCurrentLesson(firstLesson);
      if (firstLesson) {
        navigate(`/lesson/${courseId}/${mod.id}/${firstLesson.id}`);
      }
    } catch (err) {
      console.error('Failed to load lessons:', err);
    }
  }

  function handleLessonChange(lesson) {
    if (lesson.id === currentLesson?.id) return;
    setCurrentLesson(lesson);
    navigate(`/lesson/${courseId}/${currentModule.id}/${lesson.id}`);
  }

  function handleTimeUpdate(e) {
    if (currentLesson) {
      localStorage.setItem(`lesson_${courseId}_${currentLesson.id}_time`, e.target.currentTime);
    }
  }

  useEffect(() => {
    if (currentLesson && videoRef.current) {
      const savedTime = localStorage.getItem(`lesson_${courseId}_${currentLesson.id}_time`);
      if (savedTime) {
        videoRef.current.currentTime = Number(savedTime);
      }
    }
  }, [currentLesson, courseId]);

  if (error) {
    return (
      <div className="container" style={{paddingTop: 'var(--spacing-unit) * 8'}}>
        <div className="alert alert-danger" style={{textAlign:'center'}}>
          <p>{error}</p>
          <Link to={`/courses/${courseId}`} className="button button-secondary" style={{marginTop: 'var(--spacing-unit) * 2'}}>
            Back to Course Details
          </Link>
        </div>
      </div>
    );
  }

  if (!currentLesson || !course) {
    return <div style={{textAlign:'center', marginTop:64}}>Loading lesson player...</div>;
  }

  return (
    <div className="container-fluid" style={{padding: 'var(--spacing-unit) * 4'}}>
      <div className="lesson-player-layout">
        {/* Main Content */}
        <div className="lesson-content-main">
          <div className="video-player-wrapper">
            {currentLesson.contentUrl ? (
              <video
                ref={videoRef}
                key={currentLesson.id} // Force re-render on lesson change
                src={currentLesson.contentUrl}
                controls
                autoPlay
                onTimeUpdate={handleTimeUpdate}
                style={{width:'100%', height:'100%', borderRadius:'var(--radius-lg)', background:'#000'}}
              />
            ) : (
              <div className="empty-state" style={{height:'100%', display:'flex', flexDirection:'column', justifyContent:'center'}}>
                No video available for this lesson.
              </div>
            )}
          </div>
          
          <div className="lesson-details-card card">
            <h1 style={{margin:0, fontSize:'1.75rem'}}>{currentLesson.title}</h1>
            {currentModule && (
              <p style={{margin:'8px 0 0 0', color:'var(--text-secondary)', fontSize:'1rem'}}>
                From module: <span style={{fontWeight:600}}>{currentModule.title}</span>
              </p>
            )}
            {currentLesson.description && (
              <div style={{marginTop: 'var(--spacing-unit) * 4', paddingTop: 'var(--spacing-unit) * 4', borderTop: '1px solid var(--border-color)'}}>
                <h3 style={{fontSize:'1.1rem', marginTop:0, fontWeight:600}}>Lesson Description</h3>
                <p style={{color:'var(--text-primary)', lineHeight:1.7, margin:0}}>{currentLesson.description}</p>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="lesson-sidebar-nav card">
          <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'var(--spacing-unit) * 4'}}>
            <h2 style={{marginTop:0, fontSize:'1.25rem', marginBottom:0}}>{course.title}</h2>
            <Link to={`/courses/${courseId}`} className="button button-secondary button-sm">
              ← Back
            </Link>
          </div>
          
          <div className="curriculum-list">
            {modules.map(mod => (
              <div key={mod.id} className={`curriculum-module ${mod.id === currentModule?.id ? 'active' : ''}`}>
                <div 
                  className="curriculum-module-header"
                  onClick={() => handleModuleChange(mod)}
                >
                  {mod.title}
                </div>
                
                {mod.id === currentModule?.id && lessons.length > 0 && (
                  <div className="curriculum-lesson-list">
                    {lessons.map((lesson, idx) => (
                      <div
                        key={lesson.id}
                        onClick={() => handleLessonChange(lesson)}
                        className={`curriculum-lesson-item ${lesson.id === currentLesson?.id ? 'active' : ''}`}
                      >
                        <span className="lesson-index">{idx + 1}</span>
                        <span className="lesson-title-text">{lesson.title}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

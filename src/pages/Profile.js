import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { getProfile, getMyEnrolledCourses, updateProfile, uploadAvatar } from '../lib/api';
import { getToken } from '../lib/auth';

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [error, setError] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    async function load() {
      try {
        const token = getToken();
        const p = await getProfile(token);
        setProfile(p);
        setEditForm({
          name: p.name || '',
          phone: p.phone || '',
          bio: p.bio || '',
          gender: p.gender || '',
          avatar: p.avatar || ''
        });
        try {
          const enrolled = await getMyEnrolledCourses(token);
          setEnrolledCourses(Array.isArray(enrolled) ? enrolled : Object.values(enrolled || []));
        } catch (e) {
          console.warn('Unable to load enrolled courses:', e);
        }
      } catch (err) {
        setError(err.message);
      }
    }
    load();
  }, []);

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const token = getToken();
      const updated = await updateProfile(editForm, token);
      setProfile(updated);
      setEditMode(false);
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to update profile: ' + err.message });
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    setEditForm({
      name: profile.name || '',
      phone: profile.phone || '',
      bio: profile.bio || '',
      gender: profile.gender || '',
      avatar: profile.avatar || ''
    });
    setEditMode(false);
    setMessage(null);
  }

  async function handleAvatarUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setMessage({ type: 'error', text: 'Please select an image file' });
      return;
    }

    // Validate file size (10MB max)
    if (file.size > 10 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'Image size should be less than 10MB' });
      return;
    }

    setUploading(true);
    setMessage(null);
    try {
      const token = getToken();
      const response = await uploadAvatar(file, token);
      
      // Update profile and edit form with new avatar URL
      const updatedProfile = { ...profile, avatar: response.avatarUrl };
      setProfile(updatedProfile);
      setEditForm({ ...editForm, avatar: response.avatarUrl });
      
      setMessage({ type: 'success', text: 'Avatar uploaded successfully!' });
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to upload avatar: ' + err.message });
    } finally {
      setUploading(false);
    }
  }

  if (error) return <div className="error">{error}</div>;
  if (!profile) return <div style={{textAlign:'center', marginTop:64}}>Loading profile...</div>;

  return (
    <div style={{maxWidth:1000, margin:'32px auto', padding:32}}>
      {/* Message Banner */}
      {message && (
        <div style={{
          marginBottom:16,
          padding:16,
          borderRadius:8,
          background: message.type === 'success' ? '#d1fae5' : '#fee2e2',
          color: message.type === 'success' ? '#065f46' : '#991b1b',
          textAlign:'center',
          fontWeight:'bold'
        }}>
          {message.text}
        </div>
      )}

      {/* Profile Header */}
      <div style={{background:'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', borderRadius:12, padding:32, marginBottom:32, color:'#fff'}}>
        {!editMode ? (
          <div style={{display:'flex', alignItems:'center', gap:24}}>
            <div style={{
              width:100, 
              height:100, 
              borderRadius:'50%', 
              background: profile.avatar ? `url(${profile.avatar}) center/cover` : '#fff',
              display:'flex', 
              alignItems:'center', 
              justifyContent:'center',
              fontSize:40,
              fontWeight:'bold',
              color: profile.avatar ? 'transparent' : '#667eea',
              border: '3px solid #fff'
            }}>
              {!profile.avatar && (profile.name || profile.fullName || profile.email || 'U')[0].toUpperCase()}
            </div>
            <div style={{flex:1}}>
              <h1 style={{margin:0, fontSize:32}}>{profile.name || profile.fullName || 'User'}</h1>
              <p style={{margin:'8px 0 0 0', fontSize:16, opacity:0.9}}>{profile.email}</p>
              {profile.phone && (
                <p style={{margin:'4px 0 0 0', fontSize:14, opacity:0.8}}>📞 {profile.phone}</p>
              )}
              <span style={{
                display:'inline-block',
                marginTop:8,
                padding:'4px 12px',
                background:'rgba(255,255,255,0.2)',
                borderRadius:16,
                fontSize:14,
                fontWeight:'bold',
                textTransform:'uppercase'
              }}>
                {profile.role}
              </span>
            </div>
            <button 
              onClick={() => setEditMode(true)}
              style={{
                padding:'12px 24px',
                background:'rgba(255,255,255,0.2)',
                border:'2px solid #fff',
                borderRadius:8,
                color:'#fff',
                cursor:'pointer',
                fontWeight:'bold',
                fontSize:16,
                transition:'all 0.2s'
              }}
              onMouseEnter={e => e.target.style.background = 'rgba(255,255,255,0.3)'}
              onMouseLeave={e => e.target.style.background = 'rgba(255,255,255,0.2)'}
            >
              ✏️ Edit Profile
            </button>
          </div>
        ) : (
          <form onSubmit={handleSaveProfile}>
            <h2 style={{marginTop:0, marginBottom:24}}>Edit Profile</h2>
            
            {/* Avatar Upload Section */}
            <div style={{marginBottom:24, display:'flex', alignItems:'center', gap:16}}>
              <div style={{
                width:100, 
                height:100, 
                borderRadius:'50%', 
                background: editForm.avatar ? `url(${editForm.avatar}) center/cover` : '#fff',
                display:'flex', 
                alignItems:'center', 
                justifyContent:'center',
                fontSize:40,
                fontWeight:'bold',
                color: editForm.avatar ? 'transparent' : '#667eea',
                border: '3px solid #fff',
                position:'relative'
              }}>
                {!editForm.avatar && (profile.name || profile.fullName || profile.email || 'U')[0].toUpperCase()}
              </div>
              <div>
                <input 
                  type="file" 
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  style={{display:'none'}}
                />
                <button 
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  style={{
                    padding:'10px 20px',
                    background:'#fff',
                    border:'none',
                    borderRadius:6,
                    color:'#667eea',
                    cursor: uploading ? 'not-allowed' : 'pointer',
                    fontWeight:'bold',
                    fontSize:14,
                    marginBottom:8,
                    display:'block'
                  }}
                >
                  {uploading ? '⏳ Uploading...' : '📷 Upload Avatar'}
                </button>
                <p style={{margin:0, fontSize:12, opacity:0.8}}>
                  Click to select an image (max 10MB)
                </p>
              </div>
            </div>

            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:16}}>
              <div>
                <label style={{display:'block', marginBottom:4, fontSize:14, fontWeight:'bold'}}>Name</label>
                <input 
                  type="text" 
                  value={editForm.name} 
                  onChange={e => setEditForm({...editForm, name: e.target.value})}
                  style={{width:'100%', padding:'10px', borderRadius:6, border:'none', fontSize:16}}
                  required
                />
              </div>
              <div>
                <label style={{display:'block', marginBottom:4, fontSize:14, fontWeight:'bold'}}>Phone</label>
                <input 
                  type="tel" 
                  value={editForm.phone} 
                  onChange={e => setEditForm({...editForm, phone: e.target.value})}
                  style={{width:'100%', padding:'10px', borderRadius:6, border:'none', fontSize:16}}
                />
              </div>
              <div>
                <label style={{display:'block', marginBottom:4, fontSize:14, fontWeight:'bold'}}>Gender</label>
                <select 
                  value={editForm.gender} 
                  onChange={e => setEditForm({...editForm, gender: e.target.value})}
                  style={{width:'100%', padding:'10px', borderRadius:6, border:'none', fontSize:16}}
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label style={{display:'block', marginBottom:4, fontSize:14, fontWeight:'bold'}}>Avatar URL (Optional)</label>
                <input 
                  type="url" 
                  value={editForm.avatar} 
                  onChange={e => setEditForm({...editForm, avatar: e.target.value})}
                  placeholder="Or paste an avatar URL"
                  style={{width:'100%', padding:'10px', borderRadius:6, border:'none', fontSize:16}}
                />
              </div>
              <div style={{gridColumn:'1 / -1'}}>
                <label style={{display:'block', marginBottom:4, fontSize:14, fontWeight:'bold'}}>Bio</label>
                <textarea 
                  value={editForm.bio} 
                  onChange={e => setEditForm({...editForm, bio: e.target.value})}
                  rows={3}
                  placeholder="Tell us about yourself..."
                  style={{width:'100%', padding:'10px', borderRadius:6, border:'none', fontSize:16, resize:'vertical'}}
                />
              </div>
            </div>
            <div style={{marginTop:16, display:'flex', gap:12}}>
              <button 
                type="submit" 
                disabled={saving}
                style={{
                  padding:'12px 32px',
                  background:'#fff',
                  border:'none',
                  borderRadius:8,
                  color:'#667eea',
                  cursor: saving ? 'not-allowed' : 'pointer',
                  fontWeight:'bold',
                  fontSize:16
                }}
              >
                {saving ? 'Saving...' : '💾 Save Changes'}
              </button>
              <button 
                type="button"
                onClick={handleCancel}
                disabled={saving}
                style={{
                  padding:'12px 32px',
                  background:'rgba(255,255,255,0.2)',
                  border:'2px solid #fff',
                  borderRadius:8,
                  color:'#fff',
                  cursor: saving ? 'not-allowed' : 'pointer',
                  fontWeight:'bold',
                  fontSize:16
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
        
        {/* Bio Section */}
        {!editMode && profile.bio && (
          <div style={{marginTop:24, padding:16, background:'rgba(255,255,255,0.1)', borderRadius:8}}>
            <p style={{margin:0, fontSize:16, lineHeight:1.6}}>{profile.bio}</p>
          </div>
        )}
      </div>

      {/* Enrolled Courses Section */}
      {profile.role?.toLowerCase() === 'student' && (
        <div style={{background:'#fff', borderRadius:12, boxShadow:'0 2px 12px #eee', padding:32}}>
          <h2 style={{marginTop:0, fontSize:24, marginBottom:24}}>My Enrolled Courses</h2>
          
          {enrolledCourses.length === 0 ? (
            <div style={{textAlign:'center', padding:48, color:'#6b7280'}}>
              <svg style={{width:64, height:64, margin:'0 auto 16px', opacity:0.5}} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              <p style={{fontSize:18}}>You haven't enrolled in any courses yet.</p>
              <Link to="/courses" className="button" style={{marginTop:16, display:'inline-block'}}>Browse Courses</Link>
            </div>
          ) : (
            <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(300px, 1fr))', gap:24}}>
              {enrolledCourses.map(course => (
                <div 
                  key={course.id} 
                  style={{
                    border:'1px solid #e5e7eb',
                    borderRadius:12,
                    overflow:'hidden',
                    transition:'transform 0.2s, box-shadow 0.2s',
                    cursor:'pointer'
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.transform = 'translateY(-4px)';
                    e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.1)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  {course.introVideo && (
                    <div style={{height:180, background:'#f3f4f6', position:'relative', overflow:'hidden'}}>
                      <video 
                        src={course.introVideo} 
                        style={{width:'100%', height:'100%', objectFit:'cover'}}
                      />
                    </div>
                  )}
                  <div style={{padding:20}}>
                    <h3 style={{margin:0, fontSize:18, marginBottom:8, color:'#111827'}}>{course.title}</h3>
                    <p style={{color:'#6b7280', fontSize:14, marginBottom:16, lineHeight:1.5}}>
                      {course.description?.substring(0, 100)}{course.description?.length > 100 ? '...' : ''}
                    </p>
                    <div style={{display:'flex', alignItems:'center', justifyContent:'space-between'}}>
                      <span style={{color:'#2563eb', fontWeight:'bold', fontSize:16}}>
                        {(course.price && Number(course.price) > 0) ? `$${Number(course.price).toFixed(2)}` : 'Free'}
                      </span>
                      <Link 
                        to={`/courses/${course.id}`} 
                        className="button secondary"
                        style={{fontSize:14, padding:'8px 16px'}}
                      >
                        Continue Learning
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Instructor Stats */}
      {profile.role?.toLowerCase() === 'instructor' && (
        <div style={{background:'#fff', borderRadius:12, boxShadow:'0 2px 12px #eee', padding:32}}>
          <h2 style={{marginTop:0, fontSize:24, marginBottom:24}}>Instructor Dashboard</h2>
          <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(200px, 1fr))', gap:16}}>
            <div style={{background:'#f0f9ff', padding:24, borderRadius:8}}>
              <p style={{margin:0, color:'#6b7280', fontSize:14}}>Total Courses</p>
              <p style={{margin:'8px 0 0 0', fontSize:32, fontWeight:'bold', color:'#2563eb'}}>-</p>
            </div>
            <div style={{background:'#f0fdf4', padding:24, borderRadius:8}}>
              <p style={{margin:0, color:'#6b7280', fontSize:14}}>Total Students</p>
              <p style={{margin:'8px 0 0 0', fontSize:32, fontWeight:'bold', color:'#16a34a'}}>-</p>
            </div>
          </div>
          <Link to="/admin/courses" className="button" style={{marginTop:24, display:'inline-block'}}>Manage Courses</Link>
        </div>
      )}
    </div>
  );
}

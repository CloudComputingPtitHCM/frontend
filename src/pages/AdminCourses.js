import React from 'react';
import { getAdminCourses, deleteCourse, updateCourse, createCourse, createModule, getCourseModules, createLesson } from '../lib/api';
import { getToken } from '../lib/auth';

const AdminCourses = () => {
  const [courses, setCourses] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [editCourse, setEditCourse] = React.useState(null);
  const [uploadCourse, setUploadCourse] = React.useState(null);
  const [form, setForm] = React.useState({ title: '', price: '', status: '' });
  const [videoFile, setVideoFile] = React.useState(null);
  const [addCourse, setAddCourse] = React.useState(false);
  const [addForm, setAddForm] = React.useState({ title: '', price: '', status: '' });
  const [addDescription, setAddDescription] = React.useState('');
  const [addIsPublished, setAddIsPublished] = React.useState(1);
  const [addThumbnail, setAddThumbnail] = React.useState(null);
  const [thumbnailPreview, setThumbnailPreview] = React.useState(null);
  const token = getToken();

  React.useEffect(() => {
    setLoading(true);
    getAdminCourses(token)
      .then(data => {
        setCourses(data);
        setLoading(false);
      })
      .catch(err => {
        setError('Không lấy được danh sách khoá học');
        setLoading(false);
      });
  }, [token]);

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc muốn xóa khoá học này?')) return;
    try {
      await deleteCourse(id, token);
      setCourses(courses.filter(c => c.id !== id));
    } catch {
      alert('Xóa khoá học thất bại');
    }
  };

  const openEdit = (course) => {
    setEditCourse(course);
    setForm({
      title: course.title || course.name || '',
      price: course.price || '',
      status: course.status || '',
    });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      await updateCourse(editCourse.id, form, token);
      setCourses(courses.map(c => c.id === editCourse.id ? { ...c, ...form } : c));
      setEditCourse(null);
    } catch {
      alert('Cập nhật khoá học thất bại');
    }
  };

  const openUpload = (course) => {
    setUploadCourse(course);
    setVideoFile(null);
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!videoFile) return alert('Chọn file video/chapter!');
    // TODO: Gọi API upload video/chapter cho course
    alert('Đã upload (demo)!');
    setUploadCourse(null);
  };

  // Manage modules/lessons
  const [manageCourse, setManageCourse] = React.useState(null);
  const [modules, setModules] = React.useState([]);
  const [enrolledUsers, setEnrolledUsers] = React.useState([]);
  const [moduleForm, setModuleForm] = React.useState({ title: '', order_index: 0 });
  const [selectedModuleId, setSelectedModuleId] = React.useState(null);
  const [lessonFileLocal, setLessonFileLocal] = React.useState(null);
  const [lessonTitle, setLessonTitle] = React.useState('');

  const openManageModules = async (course) => {
    setManageCourse(course);
    try {
      const token = getToken();
      const data = await getCourseModules(course.id, token);
      setModules(Array.isArray(data) ? data : Object.values(data || []));
      try {
        const users = await import('../lib/api').then(api => api.getEnrolledUsers(course.id, token));
        setEnrolledUsers(Array.isArray(users) ? users : Object.values(users || []));
      } catch (e) {
        setEnrolledUsers([]);
      }
    } catch (e) {
      setModules([]);
    }
  };

  const handleCreateModule = async (e) => {
    e.preventDefault();
    try {
      const token = getToken();
      await createModule(manageCourse.id, moduleForm, token);
      const data = await getCourseModules(manageCourse.id, token);
      setModules(Array.isArray(data) ? data : Object.values(data || []));
      setModuleForm({ title: '', order_index: 0 });
    } catch (err) {
      alert('Tạo module thất bại: ' + err.message);
    }
  };

  const handleUploadLesson = async (e) => {
    e.preventDefault();
    if (!selectedModuleId) return alert('Chọn module trước');
    if (!lessonTitle) return alert('Nhập tiêu đề bài học');
    if (!lessonFileLocal) return alert('Chọn file bài học (video/audio)');
    try {
      const token = getToken();
      const form = new FormData();
      form.append('title', lessonTitle);
      form.append('content', lessonFileLocal);
      form.append('orderIndex', 0);
      await createLesson(manageCourse.id, selectedModuleId, form, token);
      const data = await getCourseModules(manageCourse.id, token);
      setModules(Array.isArray(data) ? data : Object.values(data || []));
      setLessonFileLocal(null);
      setLessonTitle('');
    } catch (err) {
      alert('Upload lesson thất bại: ' + err.message);
    }
  };

  const openAddCourse = () => {
    setAddCourse(true);
    setAddForm({ title: '', price: '', status: '' });
    setAddDescription('');
    setAddIsPublished(1);
    setAddThumbnail(null);
    setThumbnailPreview(null);
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!addThumbnail) return alert('Vui lòng chọn ảnh đại diện (thumbnail)!');
    try {
      const formData = new FormData();
      Object.keys(addForm).forEach(k => {
        if (addForm[k] !== undefined && addForm[k] !== null) formData.append(k, addForm[k]);
      });
      formData.append('description', addDescription);
      formData.append('isPublished', addIsPublished);
      formData.append('thumbnail', addThumbnail);
      await createCourse(formData, token);
      setAddCourse(false);
      const data = await getAdminCourses(token);
      setCourses(data);
    } catch {
      alert('Thêm khoá học thất bại');
    }
  };

  const handleThumbnailChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAddThumbnail(file);
      setThumbnailPreview(URL.createObjectURL(file));
    }
  };

  return (
    <div className="admin-content">
      <div className="admin-header">
        <h2 className="admin-title">Courses</h2>
        <button className="btn btn-primary" onClick={openAddCourse}>Add Course</button>
      </div>
      {loading ? <div>Loading...</div> : error ? <div className="error-message">{error}</div> : (
        <div className="card">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Course Name</th>
                <th>Price</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {(Array.isArray(courses) ? courses : Object.values(courses)).map(c => (
                <tr key={c.id}>
                  <td>{c.title || c.name}</td>
                  <td>{c.price ? c.price.toLocaleString() + ' đ' : '-'}</td>
                  <td><span className={`badge ${c.isPublished ? 'badge-success' : 'badge-secondary'}`}>{c.isPublished ? 'Published' : 'Draft'}</span></td>
                  <td>
                    <button className="btn btn-sm btn-warning" onClick={() => openEdit(c)}>Edit</button>
                    <button className="btn btn-sm btn-danger" onClick={() => handleDelete(c.id)}>Delete</button>
                    <button className="btn btn-sm btn-info" onClick={() => openManageModules(c)}>Manage Modules</button>
                    <button className="btn btn-sm btn-success" onClick={() => openUpload(c)}>Upload</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Course Modal */}
      {addCourse && (
        <div className="modal-overlay">
          <div className="modal-content">
            <form onSubmit={handleAddSubmit}>
              <h3>Add New Course</h3>
              <div className="form-group">
                <label>Course Name</label>
                <input className="form-control" value={addForm.title} onChange={e => setAddForm({ ...addForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Price</label>
                <input type="number" className="form-control" value={addForm.price} onChange={e => setAddForm({ ...addForm, price: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea className="form-control" value={addDescription} onChange={e => setAddDescription(e.target.value)} />
              </div>
              <div className="form-group">
                <label>Publish Status</label>
                <select className="form-control" value={addIsPublished} onChange={e => setAddIsPublished(Number(e.target.value))}>
                  <option value={1}>Published</option>
                  <option value={0}>Draft</option>
                </select>
              </div>
              <div className="form-group">
                <label>Thumbnail</label>
                <input type="file" accept="image/*" className="form-control" onChange={handleThumbnailChange} />
                {thumbnailPreview && <img src={thumbnailPreview} alt="Thumbnail preview" className="thumbnail-preview" />}
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary">Add Course</button>
                <button type="button" className="btn" onClick={() => setAddCourse(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Course Modal */}
      {editCourse && (
        <div className="modal-overlay">
          <div className="modal-content">
            <form onSubmit={handleEditSubmit}>
              <h3>Edit Course</h3>
              <div className="form-group">
                <label>Course Name</label>
                <input className="form-control" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Price</label>
                <input type="number" className="form-control" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Status</label>
                <input className="form-control" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} />
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary">Save</button>
                <button type="button" className="btn" onClick={() => setEditCourse(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Modules Modal */}
      {manageCourse && (
        <div className="modal-overlay">
          <div className="modal-content" style={{maxWidth: '700px'}}>
            <h3>Manage Modules for: {manageCourse.title || manageCourse.name}</h3>
            
            <div className="grid-2">
                <div>
                    <h4>Existing Modules</h4>
                    <div className="card">
                        {modules.length === 0 ? <p className="muted">No modules yet.</p> : (
                        <ul className="module-list">
                            {modules.map(m => (
                            <li key={m.id}>
                                <span>{m.title} (Order: {m.orderIndex ?? m.order_index})</span>
                                <button className={`btn btn-sm ${selectedModuleId === m.id ? 'btn-success' : ''}`} onClick={() => setSelectedModuleId(m.id)}>
                                    {selectedModuleId === m.id ? 'Selected' : 'Select'}
                                </button>
                            </li>
                            ))}
                        </ul>
                        )}
                    </div>

                    <form onSubmit={handleCreateModule} className="card">
                        <h4>Create New Module</h4>
                        <div className="form-group">
                            <label>Module Title</label>
                            <input placeholder="Module title" className="form-control" value={moduleForm.title} onChange={e => setModuleForm({ ...moduleForm, title: e.target.value })} />
                        </div>
                        <div className="form-group">
                            <label>Order Index</label>
                            <input type="number" placeholder="Order index" className="form-control" value={moduleForm.order_index} onChange={e => setModuleForm({ ...moduleForm, order_index: Number(e.target.value) })} />
                        </div>
                        <button type="submit" className="btn btn-primary">Create Module</button>
                    </form>
                </div>

                <div>
                    <h4>Upload Lesson</h4>
                    <div className="card">
                        <p>Selected Module ID: <strong>{selectedModuleId || 'None'}</strong></p>
                        <form onSubmit={handleUploadLesson}>
                            <div className="form-group">
                            <label>Lesson Title:</label>
                            <input 
                                type="text" 
                                value={lessonTitle} 
                                onChange={e => setLessonTitle(e.target.value)} 
                                placeholder="Enter lesson title"
                                className="form-control"
                                required
                            />
                            </div>
                            <div className="form-group">
                            <label>Lesson File (Video/Audio):</label>
                            <input type="file" className="form-control" accept="video/*,audio/*" onChange={e => setLessonFileLocal(e.target.files[0])} required />
                            </div>
                            <div className="form-actions">
                                <button type="submit" className="btn btn-success">Upload Lesson</button>
                                <button type="button" className="btn" onClick={() => { setSelectedModuleId(null); setLessonFileLocal(null); setLessonTitle(''); }}>Reset</button>
                            </div>
                        </form>
                    </div>
                    
                    {enrolledUsers.length > 0 && (
                    <div className="card">
                        <h4>Enrolled Students</h4>
                        <ul className="enrolled-users-list">
                        {enrolledUsers.map((email, idx) => (
                            <li key={idx}>{email}</li>
                        ))}
                        </ul>
                    </div>
                    )}
                </div>
            </div>
            
            <div className="form-actions">
              <button type="button" className="btn" onClick={() => setManageCourse(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Upload Video Modal */}
      {uploadCourse && (
        <div className="modal-overlay">
          <div className="modal-content">
            <form onSubmit={handleUploadSubmit}>
              <h3>Upload video/chapter</h3>
              <div className="form-group">
                <input type="file" className="form-control" accept="video/*,.mp4,.avi,.mov" onChange={e => setVideoFile(e.target.files[0])} />
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-success">Upload</button>
                <button type="button" className="btn" onClick={() => setUploadCourse(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCourses;

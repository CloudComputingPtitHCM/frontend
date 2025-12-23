import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createCourse, updateCourse, getAdminCourses } from '../lib/api';
import { getToken } from '../lib/auth';

export default function CourseForm() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [isEditMode, setIsEditMode] = useState(false);
    const [formState, setFormState] = useState({
        title: '',
        description: '',
        price: 0,
        isPublished: true,
    });
    const [thumbnailFile, setThumbnailFile] = useState(null);
    const [thumbnailPreview, setThumbnailPreview] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const token = getToken();

    useEffect(() => {
        if (id) {
            setIsEditMode(true);
            setLoading(true);
            (async () => {
                try {
                    const courses = await getAdminCourses(token);
                    const course = (courses || []).find(c => String(c.id) === String(id));
                    if (course) {
                        setFormState({
                            title: course.title || '',
                            description: course.description || '',
                            price: course.price || 0,
                            isPublished: course.isPublished || false,
                        });
                        if (course.thumbnail) {
                            setThumbnailPreview(course.thumbnail);
                        }
                    } else {
                        setError('Course not found.');
                    }
                } catch (e) {
                    setError(e.message || 'Failed to load course data.');
                } finally {
                    setLoading(false);
                }
            })();
        }
    }, [id, token]);

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormState(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value,
        }));
    };

    const handleFileChange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) {
            setThumbnailFile(file);
            setThumbnailPreview(URL.createObjectURL(file));
        }
    };

    async function handleSubmit(e) {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const payload = { ...formState, price: Number(formState.price) };
            if (thumbnailFile) {
                payload.thumbnail = thumbnailFile;
            }

            if (isEditMode) {
                await updateCourse(id, payload, token);
                alert('Course updated successfully!');
            } else {
                await createCourse(payload, token);
                alert('Course created successfully!');
            }
            navigate('/admin');
        } catch (err) {
            setError(err.message || 'An error occurred. Please try again.');
        } finally {
            setLoading(false);
        }
    }

    if (loading && isEditMode) {
        return <div className="container"><p>Loading course details...</p></div>;
    }

    return (
        <div className="admin-content">
            <div className="admin-header">
                <h1>{isEditMode ? 'Edit Course' : 'Create New Course'}</h1>
            </div>
            <div className="card" style={{ maxWidth: '800px' }}>
                <form onSubmit={handleSubmit}>
                    {error && <div className="alert alert-danger">{error}</div>}
                    
                    <div className="form-group">
                        <label htmlFor="title">Course Title</label>
                        <input
                            id="title"
                            name="title"
                            type="text"
                            className="form-control"
                            placeholder="e.g., Introduction to React"
                            value={formState.title}
                            onChange={handleInputChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="description">Course Description</label>
                        <textarea
                            id="description"
                            name="description"
                            className="form-control"
                            rows="5"
                            placeholder="Describe the course content, target audience, and learning outcomes."
                            value={formState.description}
                            onChange={handleInputChange}
                        ></textarea>
                    </div>

                    <div className="form-group">
                        <label htmlFor="price">Price ($)</label>
                        <input
                            id="price"
                            name="price"
                            type="number"
                            className="form-control"
                            min="0"
                            step="0.01"
                            value={formState.price}
                            onChange={handleInputChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="thumbnail">Thumbnail Image</label>
                        <input
                            id="thumbnail"
                            type="file"
                            className="form-control"
                            accept="image/*"
                            onChange={handleFileChange}
                        />
                        {thumbnailPreview && (
                            <div className="thumbnail-preview">
                                <img src={thumbnailPreview} alt="Thumbnail preview" />
                            </div>
                        )}
                    </div>

                    <div className="form-group form-check">
                        <input
                            id="isPublished"
                            name="isPublished"
                            type="checkbox"
                            className="form-check-input"
                            checked={formState.isPublished}
                            onChange={handleInputChange}
                        />
                        <label htmlFor="isPublished" className="form-check-label">
                            Publish this course immediately
                        </label>
                    </div>

                    <div className="form-actions">
                        <button type="button" className="btn btn-secondary" onClick={() => navigate('/admin')} disabled={loading}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={loading}>
                            {loading ? 'Saving...' : (isEditMode ? 'Save Changes' : 'Create Course')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

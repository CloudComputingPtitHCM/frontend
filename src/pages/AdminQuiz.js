import React, { useEffect, useState } from 'react';
import { createQuiz, createQuizQuestion, getQuizzesByCourse, getAdminCourses, deleteQuiz } from '../lib/api';
import { getToken } from '../lib/auth';

const AdminQuiz = () => {
    const [quizForm, setQuizForm] = useState({ title: '', duration: 30, courseId: '' });
    const [questionForm, setQuestionForm] = useState({ question: '', options: ['', '', '', ''], answer: 0 });
    const [createdQuizId, setCreatedQuizId] = useState(null);
    const [courses, setCourses] = useState([]);
    const [quizzes, setQuizzes] = useState([]);
    const [selectedCourseId, setSelectedCourseId] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);
    const token = getToken();

    useEffect(() => {
        getAdminCourses(token)
            .then(data => setCourses(Array.isArray(data) ? data : Object.values(data)))
            .catch(() => setCourses([]));
    }, [token]);

    useEffect(() => {
        if (selectedCourseId) {
            setLoading(true);
            getQuizzesByCourse(selectedCourseId, token)
                .then(data => {
                    setQuizzes(Array.isArray(data) ? data : []);
                    setLoading(false);
                })
                .catch(() => {
                    setQuizzes([]);
                    setLoading(false);
                    setError('Failed to load quizzes.');
                });
        } else {
            setQuizzes([]);
        }
    }, [selectedCourseId, token]);

    const handleCreateQuiz = async (e) => {
        e.preventDefault();
        try {
            const res = await createQuiz(quizForm.courseId, { title: quizForm.title, duration: quizForm.duration }, token);
            setCreatedQuizId(res.id);
            alert('Quiz created! Now add questions.');
        } catch (err) {
            alert('Failed to create quiz: ' + err.message);
        }
    };

    const handleAddQuestion = async (e) => {
        e.preventDefault();
        if (!createdQuizId) return alert('Quiz not created yet!');
        if (!questionForm.question.trim()) return alert('Question text required');
        if (questionForm.options.some(opt => !opt.trim())) return alert('All options required');

        try {
            const options = questionForm.options.map((opt, idx) => ({
                option_text: opt,
                is_correct: idx === questionForm.answer
            }));
            await createQuizQuestion(createdQuizId, { question: questionForm.question, options }, token);
            setQuestionForm({ question: '', options: ['', '', '', ''], answer: 0 });
            alert('Question added successfully!');
        } catch (err) {
            alert('Failed to add question: ' + err.message);
        }
    };

    const finishQuizCreation = () => {
        setShowAddModal(false);
        setCreatedQuizId(null);
        setQuizForm({ title: '', duration: 30, courseId: '' });
        setQuestionForm({ question: '', options: ['', '', '', ''], answer: 0 });
        if (selectedCourseId) {
            getQuizzesByCourse(selectedCourseId, token)
                .then(data => setQuizzes(Array.isArray(data) ? data : []))
                .catch(() => setQuizzes([]));
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this quiz?')) return;
        try {
            await deleteQuiz(id, token);
            setQuizzes(quizzes.filter(q => q.id !== id));
        } catch {
            alert('Failed to delete quiz.');
        }
    };

    const resetAndCloseModal = () => {
        setShowAddModal(false);
        setCreatedQuizId(null);
        setQuizForm({ title: '', duration: 30, courseId: '' });
        setQuestionForm({ question: '', options: ['', '', '', ''], answer: 0 });
    };

    return (
        <div className="admin-content">
            <div className="admin-header">
                <h1>Quiz Management</h1>
                <div className="admin-header-actions">
                    <select
                        value={selectedCourseId}
                        onChange={e => setSelectedCourseId(e.target.value)}
                        className="form-select"
                    >
                        <option value="">-- Select a Course --</option>
                        {courses.map(c => (
                            <option value={c.id} key={c.id}>{c.title || c.name}</option>
                        ))}
                    </select>
                    <button
                        className="btn btn-primary"
                        onClick={() => setShowAddModal(true)}
                        disabled={!selectedCourseId}
                    >
                        Add New Quiz
                    </button>
                </div>
            </div>

            {loading && <div>Loading quizzes...</div>}
            {error && <div className="error-message">{error}</div>}

            {!loading && !error && !selectedCourseId && (
                <div className="placeholder-text">Please select a course to view its quizzes.</div>
            )}

            {!loading && !error && selectedCourseId && quizzes.length === 0 && (
                <div className="placeholder-text">No quizzes found for this course.</div>
            )}

            {quizzes.length > 0 && (
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>Quiz Title</th>
                            <th>Duration (min)</th>
                            <th>Questions</th>
                            <th>Created</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {quizzes.map((q) => (
                            <tr key={q.id}>
                                <td>{q.title}</td>
                                <td>{q.duration}</td>
                                <td>{q.questionCount || 'N/A'}</td>
                                <td>{new Date(q.createdAt).toLocaleDateString()}</td>
                                <td>
                                    <button className="btn btn-danger" onClick={() => handleDelete(q.id)}>Delete</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            {showAddModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        {!createdQuizId ? (
                            <form onSubmit={handleCreateQuiz}>
                                <h2>Create New Quiz</h2>
                                <div className="form-group">
                                    <label htmlFor="quizTitle">Quiz Title</label>
                                    <input
                                        id="quizTitle"
                                        type="text"
                                        className="form-control"
                                        value={quizForm.title}
                                        onChange={e => setQuizForm({ ...quizForm, title: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="duration">Duration (minutes)</label>
                                    <input
                                        id="duration"
                                        type="number"
                                        className="form-control"
                                        min="1"
                                        value={quizForm.duration}
                                        onChange={e => setQuizForm({ ...quizForm, duration: Number(e.target.value) })}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Course</label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        value={courses.find(c => c.id === selectedCourseId)?.title || ''}
                                        disabled
                                    />
                                     <input type="hidden" value={quizForm.courseId = selectedCourseId} />
                                </div>
                                <div className="modal-actions">
                                    <button type="submit" className="btn btn-primary">Create & Add Questions</button>
                                    <button type="button" className="btn btn-secondary" onClick={resetAndCloseModal}>Cancel</button>
                                </div>
                            </form>
                        ) : (
                            <form onSubmit={handleAddQuestion} className="add-questions-form">
                                <h2>Add Questions to "{quizForm.title}"</h2>
                                <div className="form-group">
                                    <label htmlFor="questionText">Question</label>
                                    <input
                                        id="questionText"
                                        type="text"
                                        className="form-control"
                                        value={questionForm.question}
                                        onChange={e => setQuestionForm({ ...questionForm, question: e.target.value })}
                                        required
                                    />
                                </div>
                                {questionForm.options.map((opt, i) => (
                                    <div className="form-group" key={i}>
                                        <label htmlFor={`option${i}`}>Option {i + 1}</label>
                                        <input
                                            id={`option${i}`}
                                            type="text"
                                            className="form-control"
                                            value={opt}
                                            onChange={e => {
                                                const newOptions = [...questionForm.options];
                                                newOptions[i] = e.target.value;
                                                setQuestionForm({ ...questionForm, options: newOptions });
                                            }}
                                            required
                                        />
                                    </div>
                                ))}
                                <div className="form-group">
                                    <label htmlFor="correctAnswer">Correct Answer</label>
                                    <select
                                        id="correctAnswer"
                                        className="form-control"
                                        value={questionForm.answer}
                                        onChange={e => setQuestionForm({ ...questionForm, answer: Number(e.target.value) })}
                                    >
                                        {questionForm.options.map((opt, i) => (
                                            <option value={i} key={i}>Option {i + 1}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="modal-actions">
                                    <button type="submit" className="btn btn-success">Add Another Question</button>
                                    <button type="button" className="btn btn-primary" onClick={finishQuizCreation}>Finish & Close</button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminQuiz;

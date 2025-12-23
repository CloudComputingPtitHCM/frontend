import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { submitQuiz, getQuizQuestions } from '../lib/api';
import { getToken } from '../lib/auth';

export default function Quiz() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [questions, setQuestions] = useState([]);
    const [answers, setAnswers] = useState({});
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [quizTitle, setQuizTitle] = useState('');

    useEffect(() => {
        async function load() {
            try {
                const token = getToken();
                if (!token) {
                    navigate('/login');
                    return;
                }
                setLoading(true);
                const data = await getQuizQuestions(id, token);

                // Handle if data is directly an array of questions
                let questionsList = [];
                if (Array.isArray(data)) {
                    questionsList = data;
                } else if (data && Array.isArray(data.questions)) {
                    questionsList = data.questions;
                    if (data.quizTitle) {
                        setQuizTitle(data.quizTitle);
                    }
                }

                if (questionsList.length > 0) {
                    const formatted = questionsList.map((q, idx) => ({
                        id: q.id,
                        text: q.question,
                        options: (q.options || []).map(opt => ({
                            id: opt.id,
                            optionText: opt.optionText || opt.option_text,
                            isCorrect: opt.isCorrect || opt.is_correct
                        }))
                    }));
                    console.log('Formatted questions:', formatted); // Debug log
                    setQuestions(formatted);
                } else {
                    setError('No questions found for this quiz.');
                }
            } catch (e) {
                setError(e.message || 'Failed to load quiz questions.');
            } finally {
                setLoading(false);
            }
        }
        load();
    }, [id, navigate]);

    function setAnswer(questionId, optionId) {
        setAnswers(prev => ({ ...prev, [questionId]: optionId }));
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (Object.keys(answers).length !== questions.length) {
            alert('Please answer all questions before submitting.');
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const token = getToken();
            // Build payload with question ID and answer text
            const payload = questions.map(q => {
                const selectedOptionId = answers[q.id];
                const selectedOption = q.options.find(opt => opt.id === selectedOptionId);
                return {
                    question: q.id,
                    answer: selectedOption ? selectedOption.optionText : ''
                };
            }).filter(item => item.question != null); // Filter out null question IDs
            
            console.log('Submitting payload:', payload); // Debug log
            
            if (payload.length !== questions.length) {
                setError('Some question IDs are missing. Please reload the page.');
                setLoading(false);
                return;
            }

            const res = await submitQuiz(id, payload, token);
            setResult(res);
        } catch (err) {
            setError(err.message || 'Failed to submit quiz.');
        } finally {
            setLoading(false);
        }
    }

    if (loading) {
        return <div className="container"><h2>Loading Quiz...</h2></div>;
    }

    if (error && !questions.length) {
        return <div className="container error-message">Error: {error}</div>;
    }

    if (result) {
        const totalQuestions = questions.length;
        const correctAnswers = Math.round((result.score / 100) * totalQuestions);
        
        return (
            <div className="container">
                <div className="quiz-result-card">
                    <h2>Quiz Completed!</h2>
                    <h3>{quizTitle}</h3>
                    <p className="quiz-score">Your Score: <span>{result.score?.toFixed(2)}%</span></p>
                    <p>You answered {correctAnswers} out of {totalQuestions} questions correctly.</p>
                    <p>Submitted at: {new Date(result.submittedAt).toLocaleString()}</p>
                    <button onClick={() => navigate(-1)} className="btn btn-primary">Back to Course</button>
                </div>
            </div>
        );
    }

    return (
        <div className="container">
            <div className="quiz-header">
                <h1>{quizTitle || 'Quiz'}</h1>
                <p>Answer all the questions below.</p>
            </div>
            {error && <div className="error-message">{error}</div>}
            <form onSubmit={handleSubmit} className="quiz-form">
                {questions.map((q, idx) => (
                    <div key={q.id} className="quiz-question-card">
                        <div className="question-text">{idx + 1}. {q.text}</div>
                        <div className="question-options">
                            {q.options.map(opt => (
                                <label key={opt.id} className={`option-label ${answers[q.id] === opt.id ? 'selected' : ''}`}>
                                    <input
                                        type="radio"
                                        name={`q${q.id}`}
                                        value={opt.id}
                                        onChange={() => setAnswer(q.id, opt.id)}
                                        checked={answers[q.id] === opt.id}
                                        required
                                    />
                                    <span>{opt.optionText}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                ))}
                <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
                    {loading ? 'Submitting...' : 'Submit Quiz'}
                </button>
            </form>
        </div>
    );
}

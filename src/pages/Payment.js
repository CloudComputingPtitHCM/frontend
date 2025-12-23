import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { simulatePayment } from '../lib/api';
import { getToken } from '../lib/auth';

export default function Payment() {
    const { state } = useLocation();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState(null);
    const [error, setError] = useState(null);

    const courseId = state?.courseId;
    const order = state?.res || state?.order; // res is the response from checkout API
    const courseTitle = state?.courseTitle;
    const coursePrice = state?.coursePrice;

    useEffect(() => {
        if (!order || !order.id) {
            setError('No order information available. Please start from the course page.');
        }
    }, [order]);

    async function handlePaid() {
        if (!order || !order.id) return;
        const token = getToken();
        if (!token) {
            navigate('/login');
            return;
        }
        try {
            setLoading(true);
            setMessage(null);
            setError(null);
            await simulatePayment(order.id, token);
            setMessage('Payment successful! You are now enrolled in the course. Redirecting...');
            setTimeout(() => {
                navigate(`/courses/${courseId}`);
            }, 2500);
        } catch (err) {
            setError('Payment failed: ' + (err.message || 'Please try again.'));
        } finally {
            setLoading(false);
        }
    }

    function handleCancel() {
        navigate(`/courses/${courseId}`);
    }

    if (error && !order) {
        return (
            <div className="container">
                <div className="card" style={{ maxWidth: 600, margin: '40px auto', textAlign: 'center' }}>
                    <h2>Payment Error</h2>
                    <div className="alert alert-error" style={{ marginTop: 16 }}>{error}</div>
                    <button className="button secondary" style={{ marginTop: 16 }} onClick={() => navigate('/courses')}>
                        Back to Courses
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="container">
            <div className="payment-card">
                <h2>Complete Your Payment</h2>
                <p className="muted">Securely complete your transaction to enroll in the course.</p>

                <div className="order-summary-card">
                    <h3>Order Summary</h3>
                    <div className="summary-item">
                        <span><strong>Course:</strong></span>
                        <span>{courseTitle}</span>
                    </div>
                    <div className="summary-item">
                        <span><strong>Order ID:</strong></span>
                        <span>#{order?.id}</span>
                    </div>
                    <div className="summary-item">
                        <span><strong>Status:</strong></span>
                        <span className="badge badge-warning">{order?.status || 'PENDING'}</span>
                    </div>
                    <div className="summary-total">
                        <span><strong>Total Amount:</strong></span>
                        <span className="total-price">${Number(coursePrice).toFixed(2)}</span>
                    </div>
                </div>

                <div className="payment-method-card">
                    <h3>Payment Method</h3>
                    <p>This is a simulated payment page. In a real application, you would see options like VNPay, Stripe, etc.</p>
                    
                    <div className="qr-code-container">
                        <p>Scan QR Code to "Pay"</p>
                        <img src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=https://github.com/nnhiep" alt="Demo QR Code" />
                    </div>
                </div>

                {message && <div className="alert alert-success">{message}</div>}
                {error && <div className="alert alert-error">{error}</div>}

                {!message && (
                    <div className="payment-actions">
                        <button className="button secondary" onClick={handleCancel} disabled={loading}>
                            Cancel Payment
                        </button>
                        <button className="button success" onClick={handlePaid} disabled={loading}>
                            {loading ? (
                                <>
                                    <div className="spinner spinner-sm" style={{marginRight: '8px'}}></div>
                                    Processing...
                                </>
                            ) : (
                                'Confirm Payment (Simulated)'
                            )}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

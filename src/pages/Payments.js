import React, { useEffect, useState } from 'react';
import { getPayments } from '../lib/api';
import { getToken } from '../lib/auth';

export default function Payments() {
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        (async () => {
            try {
                setLoading(true);
                const token = getToken();
                const data = await getPayments(token);
                setPayments(Array.isArray(data) ? data : []);
            } catch (err) {
                setError(err.message || 'Failed to fetch payments.');
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    return (
        <div className="container">
            <h1 style={{ textAlign: 'center', marginBottom: '40px' }}>My Payment History</h1>

            {loading && (
                <div className="loading-container">
                    <div className="spinner spinner-md"></div>
                    <p className="loading-text">Loading payment history...</p>
                </div>
            )}

            {error && <div className="alert alert-error">Error: {error}</div>}

            {!loading && !error && (
                payments.length === 0 ? (
                    <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
                        <p className="muted">You have not made any payments yet.</p>
                    </div>
                ) : (
                    <div className="card">
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>Payment ID</th>
                                    <th>Amount</th>
                                    <th>Status</th>
                                    <th>Date</th>
                                    <th>Payment Method</th>
                                </tr>
                            </thead>
                            <tbody>
                                {payments.map(p => (
                                    <tr key={p.id}>
                                        <td>#{p.id.toString().padStart(6, '0')}</td>
                                        <td>${p.totalAmount?.toFixed(2)}</td>
                                        <td>
                                            <span className={`badge ${p.status === 'COMPLETED' ? 'badge-success' : 'badge-warning'}`}>
                                                {p.status}
                                            </span>
                                        </td>
                                        <td>{new Date(p.paymentDate).toLocaleDateString()}</td>
                                        <td>{p.paymentMethod || 'N/A'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )
            )}
        </div>
    );
}
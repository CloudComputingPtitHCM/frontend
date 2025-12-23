import React from 'react';
import { Navigate } from 'react-router-dom';
import { getToken, getUserFromToken } from '../lib/auth';

export function PrivateRoute({ children, requiredRole }) {
  const token = getToken();
  const user = getUserFromToken();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole) {
    const userRole = user?.role || localStorage.getItem('role');
    const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    const hasRole = roles.some(r => 
      String(userRole).toLowerCase() === String(r).toLowerCase()
    );

    if (!hasRole) {
      return (
        <div className="error-container">
          <h2>Access Denied</h2>
          <p>You don't have permission to access this page.</p>
        </div>
      );
    }
  }

  return children;
}

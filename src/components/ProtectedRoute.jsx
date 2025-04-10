import React from 'react';
import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({ children }) => {
  const sessionId = localStorage.getItem('sessionId');
  
  // First check sessionId
  if (sessionId) {
    return children;
  }
  
  // Fallback to token for compatibility
  const token = localStorage.getItem('token');
  if (token) {
    return children;
  }
  
  // No authentication found, redirect to login
  return <Navigate to="/login" replace />;
};

export default ProtectedRoute; 
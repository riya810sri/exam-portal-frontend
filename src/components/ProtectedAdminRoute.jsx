import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { isAuthenticated, isAdmin, debugAuthStatus } from '../utils/authUtils';

const ProtectedAdminRoute = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    try {
      // Run debug checks
      const authStatus = debugAuthStatus();
      console.log('Auth status check result:', authStatus);
      
      // Check authentication and admin status
      const authenticated = isAuthenticated();
      const adminStatus = isAdmin();
      
      console.log('Authentication check result:', authenticated);
      console.log('Admin check result:', adminStatus);
      
      setAuthorized(authenticated && adminStatus);
      
      if (!authenticated) {
        setAuthError('Not authenticated');
      } else if (!adminStatus) {
        setAuthError('Not an admin user');
      } else {
        setAuthError(null);
      }
    } catch (err) {
      console.error('Error in admin route protection:', err);
      setAuthError(err.message);
      setAuthorized(false);
    } finally {
      setLoading(false);
    }
  }, []);
  
  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="text-center p-4">
          <div className="text-lg font-semibold mb-2">Loading...</div>
          <div className="text-sm text-gray-500">Checking authentication and permissions</div>
        </div>
      </div>
    );
  }
  
  if (!authorized) {
    console.log(`Not authorized: ${authError}, redirecting`);
    
    // If not authenticated, redirect to login
    if (authError === 'Not authenticated') {
      return <Navigate to="/login" replace />;
    }
    
    // If authenticated but not admin, redirect to dashboard
    return <Navigate to="/dashboard" replace />;
  }

  // Render children if user is authenticated and admin
  console.log('User is authorized as admin, rendering protected content');
  return children;
};

export default ProtectedAdminRoute; 
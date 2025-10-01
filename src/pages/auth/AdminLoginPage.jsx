import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLoginForm from '../components/AdminLoginForm';
import AdminOTPVerification from '../components/AdminOTPVerification';

const AdminLoginPage = () => {
  const [currentStep, setCurrentStep] = useState('credentials'); // 'credentials' or 'verification'
  const [email, setEmail] = useState('');
  const [preSessionId, setPreSessionId] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Check if user is already logged in
  useEffect(() => {
    const sessionId = localStorage.getItem('sessionId');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    
    if (sessionId && user.isAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [navigate]);

  // Handle successful credentials verification and transition to OTP step
  const handleCredentialsVerified = (verifiedEmail, token) => {
    console.log('Admin credentials verified, proceeding to OTP verification');
    setEmail(verifiedEmail);
    setPreSessionId(token);
    setCurrentStep('verification');
  };

  // Handle successful OTP verification and complete login
  const handleVerificationSuccess = (authData) => {
    console.log('Admin OTP verified successfully, completing login');
    
    const { sessionId, user } = authData;
    
    // Store the session data
    localStorage.setItem('sessionId', sessionId);
    localStorage.setItem('token', sessionId); // For compatibility with existing code
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('expiryTime', (Date.now() + 3600000).toString()); // 1 hour from now
    
    // Redirect to admin dashboard
    navigate('/admin', { replace: true });
  };

  // Go back to credentials step
  const handleBackToCredentials = () => {
    setCurrentStep('credentials');
    setPreSessionId('');
    setError('');
  };

  // Redirect to regular login
  const handleGoToRegularLogin = () => {
    navigate('/login', { replace: true });
  };

  return (
    <div className='flex justify-center items-center min-h-screen bg-gray-800 px-4 py-6 sm:px-0'>
      {error && (
        <div className="absolute top-4 left-0 right-0 mx-auto w-full max-w-md bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          <p className="text-center">{error}</p>
        </div>
      )}
      
      {currentStep === 'credentials' ? (
        <AdminLoginForm 
          onCredentialsVerified={handleCredentialsVerified}
          onGoToRegularLogin={handleGoToRegularLogin}
        />
      ) : (
        <AdminOTPVerification 
          email={email}
          tempToken={preSessionId}
          onVerificationSuccess={handleVerificationSuccess}
          onBack={handleBackToCredentials}
        />
      )}
    </div>
  );
};

export default AdminLoginPage;

import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { requestPasswordReset } from '../../api/authApi';
import VerifyResetOTP from '../../components/forms/VerifyResetOTP';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [currentStep, setCurrentStep] = useState('request'); // 'request' or 'verify'
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMessage('');

    // Basic validation
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      setLoading(false);
      return;
    }

    try {
      const response = await requestPasswordReset(email);
      console.log('Password reset request response:', response);
      
      // Show success message
      setSuccessMessage('If a user with that email exists, a verification code has been sent.');
      
      // Move to OTP verification step
      setTimeout(() => {
        setCurrentStep('verify');
      }, 1500);
      
    } catch (err) {
      console.error('Password reset request error:', err);
      // We show a generic message even if there's an error to prevent user enumeration
      setSuccessMessage('If a user with that email exists, a verification code has been sent.');
      
      // Move to OTP verification step even on error for security
      setTimeout(() => {
        setCurrentStep('verify');
      }, 1500);
    } finally {
      setLoading(false);
    }
  };

  // Handle successful OTP verification
  const handleVerificationSuccess = (token) => {
    console.log('ForgotPassword: Verification successful, received token:', token);
    
    // Ensure we have a token before navigating
    if (!token) {
      console.error('No token received from OTP verification');
      setError('Verification failed: No authentication token received.');
      return;
    }
    
    // Navigate to reset password page with email and token
    const resetUrl = `/reset-password?email=${encodeURIComponent(email)}&token=${encodeURIComponent(token)}`;
    console.log('Navigating to:', resetUrl);
    
    // Give the success message a moment to be visible before redirecting
    setTimeout(() => {
      navigate(resetUrl, { replace: true });
    }, 500);
  };

  // Go back to request step
  const handleBackToRequest = () => {
    setCurrentStep('request');
    setError('');
    setSuccessMessage('');
  };

  // Email request form
  const renderRequestForm = () => (
    <div className='w-full max-w-md p-4 sm:p-8 justify-center items-center space-y-4 bg-white rounded-lg shadow-md'>
      <h2 className='text-xl sm:text-2xl font-semibold text-center mb-6'>Forgot Password</h2>
      
      <form onSubmit={handleSubmit} className='space-y-4'>
        {/* Email */}
        <div>
          <label htmlFor="email" className='block text-sm font-medium text-gray-700'>Email</label>
          <input 
            type='email'
            id='email'
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className='w-full p-2 sm:p-3 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 text-gray-900 text-sm sm:text-base'
            placeholder="Enter your email"
          />
        </div>

        {/* Error Message */}
        {error && <p className='text-red-500 text-sm'>{error}</p>}
        
        {/* Success Message */}
        {successMessage && <p className='text-green-500 text-sm'>{successMessage}</p>}

        {/* Submit Button */}
        <button
          type='submit'
          className='w-full p-2 sm:p-3 mt-4 bg-blue-500 text-white rounded-md hover:bg-blue-600 text-sm sm:text-base transition-colors duration-200'
          disabled={loading}
        >
          {loading ? "Sending..." : "Reset Password"}
        </button>

        {/* Back to login */}
        <div className='mt-6 text-center'>
          <p className='text-xs sm:text-sm text-gray-600'>Remember your password?{' '}
            <Link to='/login' className='text-blue-500 hover:underline'>
              Login Here
            </Link>
          </p>
        </div>
      </form>
    </div>
  );

  return (
    <div className='flex justify-center items-center min-h-screen bg-gray-700 px-4 py-6 sm:px-0 text-black'>
      {currentStep === 'request' ? (
        renderRequestForm()
      ) : (
        <VerifyResetOTP 
          email={email} 
          onVerificationSuccess={handleVerificationSuccess}
          onBack={handleBackToRequest}
        />
      )}
    </div>
  );
};

export default ForgotPassword;

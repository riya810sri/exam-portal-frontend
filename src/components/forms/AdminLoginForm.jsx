import React, { useState, useEffect } from 'react';
import { adminLoginInitiate } from '../api/authApi';

const AdminLoginForm = ({ onCredentialsVerified, onGoToRegularLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  // Clear any error when input changes
  useEffect(() => {
    if (error) setError('');
  }, [email, password, error]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMessage('');

    // Basic validation
    if (!email.includes('@')) {
      setError('Please enter a valid email address');
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      setLoading(false);
      return;
    }

    try {
      console.log('Initiating admin login for:', email);
      const response = await adminLoginInitiate({ 
        email, 
        password,
        sendOTP: true // Explicitly request OTP generation
      });
      
      console.log('Admin login response:', response);
      
      // Check if the credentials were verified and OTP was sent
      if (response.preSessionId) {
        setSuccessMessage('Verification code sent to your email');
        // Pass the preSessionId for OTP verification
        onCredentialsVerified(email, response.preSessionId);
      } else if (response.tempToken) {
        // Alternative response format - backward compatibility
        setSuccessMessage('Verification code sent to your email');
        onCredentialsVerified(email, response.tempToken);
      } else {
        console.error('Unexpected response format:', response);
        setError('Failed to initiate verification. Please try again.');
      }
    } catch (err) {
      console.error('Admin login initiation error:', err);
      
      // Handle specific error cases
      if (err.response?.status === 401) {
        setError('Invalid credentials. Please check your email and password.');
      } else if (err.response?.status === 403) {
        setError('This account does not have admin privileges.');
      } else {
        setError(err.message || 'Login failed. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='w-full max-w-md p-4 sm:p-8 justify-center items-center space-y-4 bg-white rounded-lg shadow-md'>
      <h2 className='text-xl sm:text-2xl font-semibold text-center mb-6'>Admin Login</h2>
      
      {successMessage && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded text-sm mb-4">
          {successMessage}
        </div>
      )}
      
      <form onSubmit={handleSubmit} className='space-y-4'>
        {/* Email */}
        <div>
          <label htmlFor="email" className='block text-sm font-medium text-gray-700'>
            Email
          </label>
          <input 
            type='email'
            id='email'
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className='w-full p-2 sm:p-3 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-900 text-sm sm:text-base'
            placeholder="Enter your admin email"
            autoFocus
          />
        </div>

        {/* Password */}
        <div>
          <label htmlFor="password" className='block text-sm font-medium text-gray-700'>
            Password
          </label>
          <input 
            type='password'
            id='password'
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className='w-full p-2 sm:p-3 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-900 text-sm sm:text-base'
            placeholder="Enter your password"
          />
        </div>

        {/* Error Message */}
        {error && <p className='text-red-500 text-sm'>{error}</p>}

        {/* Security note */}
        <p className='text-xs text-gray-500 text-center mt-2'>
          Admin login requires two-factor authentication for enhanced security.
        </p>

        {/* Submit Button */}
        <button
          type='submit'
          className='w-full p-2 sm:p-3 mt-4 bg-purple-600 text-white rounded-md hover:bg-purple-700 text-sm sm:text-base transition-colors duration-200'
          disabled={loading}
        >
          {loading ? "Authenticating..." : "Continue"}
        </button>

        {/* Regular login link */}
        <div className='mt-6 text-center'>
          <p className='text-xs sm:text-sm text-gray-600'>
            Need regular user access? {' '}
            <button 
              type="button"
              onClick={onGoToRegularLogin}
              className='text-blue-500 hover:underline'
            >
              Login as User
            </button>
          </p>
        </div>
      </form>
    </div>
  );
};

export default AdminLoginForm;
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { resetPassword } from '../../api/authApi';

const ResetPassword = () => {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  
  const navigate = useNavigate();
  const location = useLocation();

  // Extract token and email from URL query parameters
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const tokenParam = searchParams.get('token');
    const emailParam = searchParams.get('email');
    
    console.log('Reset password page loaded with params:', { email: emailParam, token: tokenParam ? '****' : 'missing' });
    
    if (tokenParam) setToken(tokenParam);
    if (emailParam) setEmail(emailParam);
    
    // If no token or email, redirect back to forgot password
    if (!tokenParam || !emailParam) {
      console.error('Missing required params for password reset');
      navigate('/forgot-password', { 
        state: { error: 'Missing required information for password reset. Please try again.' } 
      });
    }
  }, [location, navigate]);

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

    if (!token) {
      setError('Reset token is required.');
      setLoading(false);
      return;
    }

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      setLoading(false);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      setLoading(false);
      return;
    }

    try {
      console.log('Submitting password reset with token and new password');
      
      const resetData = {
        email,
        token,
        newPassword
      };
      
      const response = await resetPassword(resetData);
      console.log('Password reset response:', response);
      
      // Show success message
      setSuccessMessage('Password has been reset successfully. You can now log in with your new password.');
      
      // Clear the form
      setNewPassword('');
      setConfirmPassword('');
      
      // Redirect to login page after a few seconds
      setTimeout(() => {
        navigate('/login', { 
          state: { 
            message: 'Your password has been reset successfully. Please log in with your new password.' 
          }
        });
      }, 3000);
    } catch (err) {
      console.error('Password reset error:', err);
      if (err.response?.status === 403) {
        // This would happen if OTP verification was skipped
        setError('OTP verification required. Please complete the verification step first.');
        
        // Redirect back to forgot password page after a moment
        setTimeout(() => {
          navigate('/forgot-password', { 
            state: { email, error: 'OTP verification required before resetting password.' } 
          });
        }, 2000);
      } else {
        setError(err.response?.data?.message || 'Invalid or expired password reset token.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Password strength indicator
  const getPasswordStrength = (password) => {
    if (!password) return { strength: 0, label: '' };
    
    let strength = 0;
    let label = 'Very Weak';
    
    // Length check
    if (password.length >= 8) strength += 1;
    
    // Complexity checks
    if (/[A-Z]/.test(password)) strength += 1; // Has uppercase
    if (/[a-z]/.test(password)) strength += 1; // Has lowercase
    if (/[0-9]/.test(password)) strength += 1; // Has number
    if (/[^A-Za-z0-9]/.test(password)) strength += 1; // Has special char
    
    // Set label based on strength
    if (strength === 1) label = 'Very Weak';
    else if (strength === 2) label = 'Weak';
    else if (strength === 3) label = 'Medium';
    else if (strength === 4) label = 'Strong';
    else if (strength === 5) label = 'Very Strong';
    
    return { strength, label };
  };

  const passwordStrength = getPasswordStrength(newPassword);
  
  // Get color for password strength indicator
  const getStrengthColor = (strength) => {
    if (strength === 0) return 'bg-gray-200';
    if (strength === 1) return 'bg-red-500';
    if (strength === 2) return 'bg-orange-500';
    if (strength === 3) return 'bg-yellow-500';
    if (strength === 4) return 'bg-green-500';
    if (strength === 5) return 'bg-green-600';
  };

  return (
    <div className='flex justify-center items-center min-h-screen bg-gray-700 px-4 py-6 sm:px-0 text-black'>
      <div className='w-full max-w-md p-4 sm:p-8 justify-center items-center space-y-4 bg-white rounded-lg shadow-md'>
        <h2 className='text-xl sm:text-2xl font-semibold text-center mb-6'>Reset Password</h2>
        
        <form onSubmit={handleSubmit} className='space-y-4'>
          {/* Email - Readonly */}
          <div>
            <label htmlFor="email" className='block text-sm font-medium text-gray-700'>Email</label>
            <input 
              type='email'
              id='email'
              value={email}
              readOnly
              className='w-full p-2 sm:p-3 mt-1 border border-gray-300 rounded-md bg-gray-50 text-gray-600 text-sm sm:text-base'
            />
          </div>

          {/* New Password */}
          <div>
            <label htmlFor="newPassword" className='block text-sm font-medium text-gray-700'>New Password</label>
            <input 
              type='password'
              id='newPassword'
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              className='w-full p-2 sm:p-3 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 text-gray-900 text-sm sm:text-base'
              placeholder="Enter new password"
            />
            
            {/* Password strength indicator */}
            {newPassword && (
              <div className="mt-2">
                <div className="flex items-center justify-between">
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div 
                      className={`h-2.5 rounded-full ${getStrengthColor(passwordStrength.strength)}`}
                      style={{ width: `${passwordStrength.strength * 20}%` }}
                    ></div>
                  </div>
                  <span className="text-xs ml-2 min-w-[80px] text-gray-600">{passwordStrength.label}</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Use at least 8 characters with uppercase, lowercase, numbers and special characters
                </p>
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <label htmlFor="confirmPassword" className='block text-sm font-medium text-gray-700'>Confirm Password</label>
            <input 
              type='password'
              id='confirmPassword'
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className='w-full p-2 sm:p-3 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 text-gray-900 text-sm sm:text-base'
              placeholder="Confirm new password"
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
            {loading ? "Resetting..." : "Reset Password"}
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
    </div>
  );
};

export default ResetPassword;

import React, { useState, useEffect, useRef } from 'react';
import { adminVerifyOTP, adminLoginInitiate } from '../api/authApi';

const AdminOTPVerification = ({ email, tempToken, onVerificationSuccess, onBack }) => {
  const [otp, setOTP] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [countdown, setCountdown] = useState(300); // 5 minutes countdown for OTP
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef([]);
  
  // Start countdown timer when component mounts
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(prevCount => {
        if (prevCount <= 1) {
          clearInterval(timer);
          setCanResend(true);
          return 0;
        }
        return prevCount - 1;
      });
    }, 1000);
    
    // Clean up timer on unmount
    return () => clearInterval(timer);
  }, []);
  
  // Handle OTP input change
  const handleOTPChange = (index, value) => {
    // Only allow digits
    if (value && !/^\d+$/.test(value)) return;

    const newOTP = [...otp];
    
    // If pasting a full OTP
    if (value.length > 1) {
      const digits = value.split('').slice(0, 6);
      const newFullOTP = Array(6).fill('');
      
      digits.forEach((digit, idx) => {
        if (idx < 6) newFullOTP[idx] = digit;
      });
      
      setOTP(newFullOTP);
      
      // Focus the last field or the next empty field
      const lastFilledIndex = newFullOTP.findIndex(d => d === '') - 1;
      const focusIndex = lastFilledIndex < 0 ? 5 : lastFilledIndex;
      inputRefs.current[focusIndex]?.focus();
      
      return;
    }

    // For single digit input and auto-focus next
    newOTP[index] = value;
    setOTP(newOTP);
    
    // Auto focus next input if current field is filled
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Handle key down for backspace navigation
  const handleKeyDown = (index, e) => {
    // Move to previous input when backspace is pressed on an empty input
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  // Verify OTP
  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMessage('');

    // Join OTP digits
    const otpValue = otp.join('');

    if (otpValue.length !== 6) {
      setError('Please enter a valid 6-digit OTP');
      setLoading(false);
      return;
    }

    try {
      console.log('Submitting admin OTP verification for email:', email);
      console.log('OTP:', otpValue, 'preSessionId:', tempToken);
      
      // Using tempToken as preSessionId for OTP verification
      const response = await adminVerifyOTP(email, otpValue, tempToken);
      
      setSuccessMessage('OTP verified successfully!');
      
      // Extract session data from response
      const { sessionId, user, isAdminSession } = response;
      
      if (sessionId && user) {
        // Ensure admin flag is set correctly
        if (isAdminSession && !user.isAdmin) {
          user.isAdmin = true;
        }
        
        // Show success message briefly before proceeding
        setTimeout(() => {
          if (onVerificationSuccess) {
            onVerificationSuccess(response);
          }
        }, 1000);
      } else {
        console.error('Invalid authentication response:', response);
        setError('Authentication failed. Please try again.');
        setLoading(false);
      }
    } catch (err) {
      console.error('Admin OTP verification failed:', err);
      
      // Handle different error responses
      if (err.response?.data?.expired) {
        setError('Verification code has expired. Please request a new one.');
        setCanResend(true);
        setCountdown(0);
      } else {
        setError(err.message || 'Invalid OTP. Please try again.');
      }
      
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResendOTP = async () => {
    if (!canResend) return;
    
    setLoading(true);
    setError('');
    
    try {
      // Go back to credentials screen to initiate a new OTP
      if (onBack) {
        onBack();
      }
    } catch (err) {
      console.error('Failed to resend admin OTP:', err);
      setError('Failed to request a new code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Format countdown time
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className='w-full max-w-md p-4 sm:p-8 justify-center items-center space-y-4 bg-white rounded-lg shadow-md'>
      <h2 className='text-xl sm:text-2xl font-semibold text-center mb-6'>Admin Verification</h2>
      
      <p className='text-sm text-gray-600 text-center mb-4'>
        Please enter the 6-digit verification code sent to <br />
        <strong className="text-blue-600">{email}</strong>
      </p>
      
      {countdown > 0 && (
        <p className="text-xs text-center text-gray-500">
          Code expires in <span className="font-medium">{formatTime(countdown)}</span>
        </p>
      )}
      
      {successMessage && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded text-sm mb-4">
          {successMessage}
        </div>
      )}
      
      <form onSubmit={handleVerifyOTP} className='space-y-6'>
        {/* OTP Input Fields */}
        <div className="flex justify-center space-x-2">
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={el => inputRefs.current[index] = el}
              type="text"
              maxLength={index === 0 ? 6 : 1}
              className="w-12 h-12 text-center text-xl font-bold border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
              value={digit}
              onChange={(e) => handleOTPChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={(e) => {
                if (index === 0) {
                  e.preventDefault();
                  const pastedData = e.clipboardData.getData('text');
                  handleOTPChange(0, pastedData);
                }
              }}
              autoFocus={index === 0}
              aria-label={`Digit ${index + 1} of verification code`}
            />
          ))}
        </div>

        {/* Error Message */}
        {error && <p className='text-red-500 text-sm text-center'>{error}</p>}

        {/* Security note */}
        <p className='text-xs text-gray-500 text-center'>
          This additional verification step helps protect your admin account.
        </p>

        {/* Submit Button */}
        <button
          type='submit'
          className='w-full p-2 sm:p-3 mt-4 bg-purple-600 text-white rounded-md hover:bg-purple-700 text-sm sm:text-base transition-colors duration-200'
          disabled={loading}
        >
          {loading ? "Verifying..." : "Verify & Login"}
        </button>

        {/* Resend OTP */}
        <div className='mt-4 text-center'>
          <button
            type="button"
            onClick={handleResendOTP}
            className={`text-purple-600 hover:underline text-sm ${!canResend ? 'cursor-not-allowed opacity-50' : ''}`}
            disabled={!canResend}
          >
            {countdown > 0 
              ? `Request new code in ${formatTime(countdown)}` 
              : "Didn't receive the code? Try again"}
          </button>
        </div>
        
        {/* Back button */}
        <div className='mt-4 text-center'>
          <button
            type="button"
            onClick={onBack}
            className='text-gray-600 hover:underline text-sm'
          >
            &larr; Back to login
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdminOTPVerification;
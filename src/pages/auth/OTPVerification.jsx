import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { verifyOTP, resendOTP, requestNewOTP, sendOTP } from '../../api/authApi';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';

const OTPVerification = () => {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [success, setSuccess] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  
  const inputRefs = useRef([]);
  const navigate = useNavigate();
  const location = useLocation();
  
  // Extract email and sessionId from location state
  const email = location.state?.email || '';
  const sessionId = location.state?.sessionId || '';

  // When component mounts, try to send OTP if not already sent
  useEffect(() => {
    // If no email is provided, redirect to registration page
    if (!email) {
      navigate('/register');
      return;
    }
    
    // Request a new OTP when the page first loads
    const requestInitialOTP = async () => {
      try {
        setStatusMessage('Sending verification code...');
        
        // Try to send an OTP using the email
        await sendOTP(email);
        
        setStatusMessage('Verification code sent! Please check your email.');
        setTimeout(() => setStatusMessage(''), 3000);
      } catch (error) {
        console.error('Error sending initial OTP:', error);
        setStatusMessage('');
        // Don't show error on initial load
      }
    };
    
    requestInitialOTP();
  }, [email, navigate]);
  
  // Set up countdown timer for OTP resend
  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    } else {
      setCanResend(true);
    }
    
    return () => clearTimeout(timer);
  }, [countdown]);
  
  // Handle OTP input change
  const handleOtpChange = (index, value) => {
    if (value.length > 1) {
      value = value.charAt(0);
    }
    
    // Only allow numbers
    if (value && !/^[0-9]$/.test(value)) {
      return;
    }
    
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    
    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1].focus();
    }
    
    // Auto-submit when all digits are entered
    if (value && index === 5) {
      const otpValue = [...newOtp].join('');
      if (otpValue.length === 6) {
        setTimeout(() => {
          document.getElementById('verify-otp-button')?.click();
        }, 300);
      }
    }
  };
  
  // Handle key press (for backspace navigation)
  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1].focus();
    }
  };
  
  // Handle paste event
  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text');
    
    // Check if pasted content is a 6-digit number
    if (/^\d{6}$/.test(pastedData)) {
      const digits = pastedData.split('');
      const newOtp = [...digits];
      setOtp(newOtp);
      
      // Focus on the last input
      inputRefs.current[5].focus();
    }
  };
  
  // Handle OTP verification
  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setStatusMessage('Verifying OTP...');
    
    const otpValue = otp.join('');
    if (otpValue.length !== 6) {
      setError('Please enter a valid 6-digit OTP');
      setStatusMessage('');
      setLoading(false);
      return;
    }
    
    try {
      // Directly call the verify OTP endpoint with the required format
      console.log(`Verifying OTP: ${otpValue} for email: ${email}`);
      
      // Try using both sessionId-based and direct verification approaches
      let response;
      try {
        if (sessionId) {
          // First try with session ID if available
          response = await verifyOTP(email, otpValue, sessionId);
        } else {
          // Fallback to direct verification without sessionId
          response = await axios.post(
            `${API_BASE_URL}/api/auth/verify-otp`,
            { email, otp: otpValue },
            { headers: { 'Content-Type': 'application/json' } }
          );
          response = response.data;
        }
      } catch (initialError) {
        console.error('Initial verification approach failed:', initialError);
        
        // Try alternate approach if first one fails
        try {
          response = await axios.post(
            `${API_BASE_URL}/api/auth/verify-otp`,
            { email, otp: otpValue },
            { 
              headers: { 
                'Content-Type': 'application/json',
                'Authorization': sessionId || ''
              }
            }
          );
          response = response.data;
        } catch (fallbackError) {
          throw fallbackError;
        }
      }
      
      console.log('Verification response:', response);
      
      if (response.verified || response.success) {
        setSuccess(true);
        setStatusMessage('Email verified successfully!');
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      } else {
        setError(response.message || 'OTP verification failed');
        setStatusMessage('');
      }
    } catch (error) {
      console.error('Error verifying OTP:', error);
      
      if (error.response?.status === 401) {
        setError('Invalid OTP. Please try again or request a new OTP.');
      } else {
        setError(error.response?.data?.message || 'Failed to verify OTP. Please try again.');
      }
      setStatusMessage('');
    } finally {
      setLoading(false);
    }
  };
  
  // Handle resend OTP
  const handleResendOTP = async () => {
    if (!canResend) return;
    
    setResendLoading(true);
    setError('');
    setStatusMessage('Sending new OTP...');
    
    try {
      // Try direct send OTP method
      const response = await sendOTP(email);
      
      setCountdown(60);
      setCanResend(false);
      setStatusMessage('A new verification code has been sent to your email');
      setTimeout(() => setStatusMessage(''), 3000);
    } catch (error) {
      console.error('Error sending OTP:', error);
      
      // If direct method fails, try alternate methods
      try {
        if (sessionId) {
          await resendOTP(email, sessionId);
        } else {
          await requestNewOTP(email);
        }
        
        setCountdown(60);
        setCanResend(false);
        setStatusMessage('A new verification code has been sent to your email');
        setTimeout(() => setStatusMessage(''), 3000);
      } catch (fallbackError) {
        console.error('All OTP sending methods failed:', fallbackError);
        setError('Failed to send verification code. Please try registering again.');
        setStatusMessage('');
      }
    } finally {
      setResendLoading(false);
    }
  };
  
  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-500 px-4 py-6 sm:px-0 text-black">
      <div className="w-full max-w-md p-4 sm:p-8 justify-center items-center space-y-4 bg-white rounded-lg shadow-md">
        <h2 className="text-xl sm:text-2xl font-semibold text-center mb-6">
          Email Verification
        </h2>
        
        {success ? (
          <div className="text-center p-4">
            <div className="mb-4 text-green-500 text-5xl">✓</div>
            <h3 className="text-lg font-medium text-green-600 mb-2">Verification Successful!</h3>
            <p className="text-gray-600 mb-4">Your email has been verified successfully.</p>
            <p className="text-gray-500">Redirecting to login page...</p>
          </div>
        ) : (
          <>
            <p className="text-sm text-gray-600 text-center mb-6">
              Please enter the 6-digit verification code sent to<br />
              <span className="font-medium text-black">{email}</span>
            </p>
            
            {statusMessage && (
              <div className="bg-blue-50 text-blue-700 p-3 rounded-md text-sm text-center mb-4">
                {statusMessage}
              </div>
            )}
            
            <form onSubmit={handleVerify} className="space-y-6">
              <div className="flex justify-center space-x-2 sm:space-x-3">
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    type="text"
                    ref={(el) => (inputRefs.current[index] = el)}
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    onPaste={index === 0 ? handlePaste : undefined}
                    maxLength={1}
                    className="w-10 h-12 sm:w-12 sm:h-14 border-2 rounded-md text-center text-xl font-bold text-gray-700 focus:border-blue-500 focus:outline-none"
                    autoFocus={index === 0}
                  />
                ))}
              </div>
              
              {error && <p className="text-xs sm:text-sm text-red-500 text-center">{error}</p>}
              
              <button
                id="verify-otp-button"
                type="submit"
                className="w-full p-2 sm:p-3 bg-blue-500 text-white rounded-md hover:bg-blue-600 text-sm sm:text-base transition-colors duration-200"
                disabled={loading}
              >
                {loading ? "Verifying..." : "Verify"}
              </button>
            </form>
            
            <div className="mt-6 text-center">
              <p className="text-xs sm:text-sm text-gray-600">
                Didn't receive the code?{' '}
                {canResend ? (
                  <button
                    onClick={handleResendOTP}
                    disabled={resendLoading}
                    className="text-blue-500 hover:underline disabled:text-gray-400 disabled:no-underline"
                  >
                    {resendLoading ? "Sending..." : "Resend verification code"}
                  </button>
                ) : (
                  <span className="text-gray-500">
                    Resend in {countdown}s
                  </span>
                )}
              </p>
            </div>
            
            <div className="mt-4 text-center">
              <button
                onClick={() => navigate('/register')}
                className="text-xs sm:text-sm text-gray-500 hover:text-gray-700"
              >
                ← Back to Registration
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default OTPVerification;

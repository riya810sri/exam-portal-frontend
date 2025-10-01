import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { verifyPasswordResetOTP, resendPasswordResetOTP } from '../../api/authApi';

const VerifyResetOTP = ({ email, onVerificationSuccess, onBack }) => {
  const [otp, setOTP] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [countdown, setCountdown] = useState(0);
  const navigate = useNavigate();

  // Handle OTP input change
  const handleOTPChange = (index, value) => {
    // Only allow digits
    if (value && !/^\d+$/.test(value)) return;

    const newOTP = [...otp];
    
    // If pasting a full OTP
    if (value.length > 1) {
      const digits = value.split('').slice(0, 6);
      const newFullOTP = [...otp];
      
      digits.forEach((digit, idx) => {
        if (idx < 6) newFullOTP[idx] = digit;
      });
      
      setOTP(newFullOTP);
      return;
    }

    // For single digit input and auto-focus next
    newOTP[index] = value;
    setOTP(newOTP);
    
    // Auto focus next input if current field is filled
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      if (nextInput) nextInput.focus();
    }
  };

  // Handle key down for backspace navigation
  const handleKeyDown = (index, e) => {
    // Move to previous input when backspace is pressed on an empty input
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`);
      if (prevInput) prevInput.focus();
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
      console.log('Submitting OTP verification for email:', email, 'OTP:', otpValue);
      const response = await verifyPasswordResetOTP(email, otpValue);
      console.log('OTP verification response:', response);
      
      setSuccessMessage('OTP verified successfully!');
      
      // Extract token from response, checking all possible property names
      const resetToken = response.resetToken || response.token || response.resetVerificationToken || response.verificationToken;
      
      console.log('Reset token extracted:', resetToken);
      
      if (resetToken) {
        // Wait a moment to show success message before redirecting
        setTimeout(() => {
          if (onVerificationSuccess) {
            console.log('Calling onVerificationSuccess with token:', resetToken);
            onVerificationSuccess(resetToken);
          } else {
            console.log('No callback provided, navigating directly to reset-password');
            const resetUrl = `/reset-password?email=${encodeURIComponent(email)}&token=${encodeURIComponent(resetToken)}`;
            console.log('Navigating to:', resetUrl);
            navigate(resetUrl);
          }
        }, 1000);
      } else {
        console.error('No token found in response:', response);
        setError('Verification successful but no reset token received. Please try again.');
        setLoading(false);
      }
    } catch (err) {
      console.error('OTP verification failed:', err);
      setError(err.response?.data?.message || 'Invalid OTP. Please try again.');
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResendOTP = async () => {
    if (countdown > 0) return;
    
    setLoading(true);
    setError('');
    setSuccessMessage('');
    
    try {
      await resendPasswordResetOTP(email);
      
      // Show success message
      setSuccessMessage('A new OTP has been sent to your email');
      
      // Start countdown timer (60 seconds)
      setCountdown(60);
      const timer = setInterval(() => {
        setCountdown(prevCount => {
          if (prevCount <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prevCount - 1;
        });
      }, 1000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resend OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Go back to forgot password
  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigate('/forgot-password');
    }
  };

  return (
    <div className='w-full max-w-md p-4 sm:p-8 justify-center items-center space-y-4 bg-white rounded-lg shadow-md'>
      <h2 className='text-xl sm:text-2xl font-semibold text-center mb-6'>Verify OTP</h2>
      
      <p className='text-sm text-gray-600 text-center mb-4'>
        Please enter the 6-digit verification code sent to <br />
        <strong className="text-blue-600">{email}</strong>
      </p>
      
      <form onSubmit={handleVerifyOTP} className='space-y-6'>
        {/* OTP Input Fields */}
        <div className="flex justify-center space-x-2">
          {otp.map((digit, index) => (
            <input
              key={index}
              id={`otp-${index}`}
              type="text"
              maxLength={index === 0 ? 6 : 1}
              className="w-12 h-12 text-center text-xl font-bold border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
            />
          ))}
        </div>

        {/* Error Message */}
        {error && <p className='text-red-500 text-sm text-center'>{error}</p>}
        
        {/* Success Message */}
        {successMessage && <p className='text-green-500 text-sm text-center'>{successMessage}</p>}

        {/* Submit Button */}
        <button
          type='submit'
          className='w-full p-2 sm:p-3 mt-4 bg-blue-500 text-white rounded-md hover:bg-blue-600 text-sm sm:text-base transition-colors duration-200'
          disabled={loading}
        >
          {loading ? "Verifying..." : "Verify OTP"}
        </button>

        {/* Resend OTP */}
        <div className='mt-4 text-center'>
          <button
            type="button"
            onClick={handleResendOTP}
            className={`text-blue-500 hover:underline text-sm ${countdown > 0 ? 'cursor-not-allowed opacity-50' : ''}`}
            disabled={loading || countdown > 0}
          >
            {countdown > 0 
              ? `Resend OTP in ${countdown}s` 
              : "Didn't receive the code? Resend OTP"}
          </button>
        </div>
        
        {/* Back button */}
        <div className='mt-4 text-center'>
          <button
            type="button"
            onClick={handleBack}
            className='text-gray-600 hover:underline text-sm'
          >
            &larr; Back to forgot password
          </button>
        </div>
      </form>
    </div>
  );
};

export default VerifyResetOTP;
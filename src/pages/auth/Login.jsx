import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../../config/api';
import { EndPOINTS } from '../../config/endpoints';
import { adminVerifyOTP } from '../../api/authApi';

const Login = () => {
    // Form states
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [loading, setLoading] = useState(false);
    
    // OTP states
    const [otp, setOTP] = useState(['', '', '', '', '', '']);
    const [countdown, setCountdown] = useState(0);
    
    // Flow control
    const [currentStep, setCurrentStep] = useState('credentials'); // 'credentials' or 'verification'
    const [tempToken, setTempToken] = useState('');
    const [isAdminLogin, setIsAdminLogin] = useState(false);
    
    const navigate = useNavigate();

    // Check if user is already logged in
    useEffect(() => {
        const sessionId = localStorage.getItem('sessionId');
        const user = JSON.parse(localStorage.getItem('user') || '{}');

        if (sessionId && user) {
            if (user.isAdmin === true) {
                navigate('/admin', { replace: true });
            } else {
                navigate('/dashboard', { replace: true });
            }
        }
    }, [navigate]);

    // Start countdown timer when OTP is sent
    useEffect(() => {
        if (countdown <= 0) return;
        
        const timer = setInterval(() => {
            setCountdown(prevCount => {
                if (prevCount <= 1) {
                    clearInterval(timer);
                    return 0;
                }
                return prevCount - 1;
            });
        }, 1000);
        
        return () => clearInterval(timer);
    }, [countdown]);

    // Handle form submission for email/password
    const handleCredentialsSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        
        try {
            // Add a flag to indicate we want to skip OTP generation for admin users
            const requestData = {
                email, 
                password,
                skipOTP: false  // Add this flag to prevent OTP generation on the backend
            };
            
            const response = await apiRequest(EndPOINTS.LOGIN, requestData);

            console.log("Login response:", response);

            const { sessionId, user, tempToken } = response;

            // Validate that we have essential user data
            if (!user || !sessionId) {
                throw new Error("Invalid response from server");
            }
            
            // Check if this is an admin user - route to OTP verification
            if (user.isAdmin === true) {
                console.log("Admin login detected, sending OTP for admin verification");
                try {
                    // Make API request to send OTP for admin
                    const otpResponse = await apiRequest(EndPOINTS.SEND_ADMIN_OTP, { 
                        email,
                        password,
                        sendOTP: true
                    });
                    
                    console.log("Admin OTP generation response:", otpResponse);
                    
                    setIsAdminLogin(true);
                    // Use either the preSessionId or tempToken for verification
                    setTempToken(otpResponse.preSessionId || tempToken || sessionId);
                    setCurrentStep('verification');
                    setSuccessMessage('A verification code has been sent to your email');
                    setCountdown(300); // Start 5-minute countdown for OTP expiry
                } catch (otpErr) {
                    console.error("Failed to send admin OTP:", otpErr);
                    setError(otpErr.message || "Failed to send verification code. Please try again.");
                }
                return;
            }

            // For regular users (non-admin), complete login immediately
            console.log("Regular user login, bypassing OTP verification");
            completeLogin(sessionId, user);
            
        } catch (err) {
            console.error("Login error:", err);
            handleLoginError(err);
        } finally {
            setLoading(false);
        }
    };

    // Handle OTP verification for admin users
    const handleVerifyOTP = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        // Join OTP digits
        const otpValue = otp.join('');

        if (otpValue.length !== 6) {
            setError('Please enter a valid 6-digit OTP');
            setLoading(false);
            return;
        }

        try {
            // Strategic console.log for debugging the verification request
            console.log('Admin OTP verification request:', { 
                email, 
                otp: otpValue, 
                preSessionId: tempToken 
            });

            const response = await adminVerifyOTP(email, otpValue, tempToken);
            
            // Extract session data from response
            const { sessionId, user, isAdminSession } = response;
            
            if (sessionId && user) {
                // Ensure admin flag is set correctly if coming from admin session
                if (isAdminSession && !user.isAdmin) {
                    user.isAdmin = true;
                }
                
                setSuccessMessage('Verification successful! Redirecting...');
                
                // Complete login with verified session
                setTimeout(() => {
                    completeLogin(sessionId, user);
                }, 1000);
            } else {
                console.error('Invalid authentication response:', response);
                setError('Authentication failed. Please try again.');
            }
        } catch (err) {
            // Enhanced error handling with structured logging
            console.error('OTP verification failed:', {
                error: err,
                message: err.response?.data?.message || err.message,
                status: err.response?.status,
                data: err.response?.data
            });
            
            // Handle expired OTP case explicitly
            if (err.response?.data?.expired) {
                setError('Verification code has expired. Please request a new one.');
                setCountdown(0); // Reset countdown to allow immediate resend
            } else {
                setError(err.response?.data?.message || 'Invalid verification code. Please try again.');
            }
        } finally {
            setLoading(false);
        }
    };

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

    // Go back to credentials step
    const handleBackToCredentials = () => {
        setCurrentStep('credentials');
        setOTP(['', '', '', '', '', '']);
        setError('');
        setSuccessMessage('');
    };

    // Request a new OTP code
    const handleResendOTP = async () => {
        if (countdown > 0) return;
        
        setLoading(true);
        setError('');
        
        try {
            if (isAdminLogin) {
                // For admin users, resend the OTP using the admin endpoint
                const response = await apiRequest(EndPOINTS.SEND_ADMIN_OTP, {
                    email, 
                    password,
                    sendOTP: true,
                    resend: true
                });
                
                console.log("Admin OTP resend response:", response);
                
                if (response.preSessionId) {
                    setTempToken(response.preSessionId);
                    setSuccessMessage('A new verification code has been sent to your email');
                    setCountdown(300); // 5 minutes expiry time
                } else {
                    setError('Failed to resend verification code. Please try again.');
                }
                setLoading(false);
                return;
            }
            
            // Regular OTP resend for non-admin users
            const response = await apiRequest(EndPOINTS.LOGIN, {
                email, password, resendOTP: true
            });
            
            if (response.success || response.tempToken) {
                setSuccessMessage('A new verification code has been sent to your email');
                setTempToken(response.tempToken || tempToken);
                setCountdown(60); // Reset countdown
            } else {
                setError('Failed to resend verification code. Please try again.');
            }
        } catch (err) {
            console.error('Error resending OTP:', err);
            setError(err.message || 'Failed to resend code. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    // Complete the login process
    const completeLogin = (sessionId, user) => {
        // Store user data and token
        // Set different expiry times based on user type:
        // Admin: 1 hour
        // Normal user: 24 hours
        const expiryTime = user.isAdmin === true 
            ? Date.now() + 3600000  // 1 hour for admins
            : Date.now() + 86400000; // 24 hours for normal users
            
        localStorage.setItem("sessionId", sessionId);
        localStorage.setItem("token", sessionId); 
        localStorage.setItem('user', JSON.stringify(user));
        localStorage.setItem("expiryTime", expiryTime.toString());
        
        // Redirect based on user role
        if (user.isAdmin === true) {
            navigate('/admin', { replace: true });
        } else {
            navigate('/dashboard', { replace: true });
        }
    };

    // Handle login errors
    const handleLoginError = (err) => {
        if (err.response?.status === 404) {
            setError("User Not Found. Please check your email or register for a new account.");
        } else if (err.response?.status === 401) {
            setError("Invalid password. Please try again.");
        } else {
            setError(err.response?.data?.message || "Login failed. Please try again.");
        }
    };

    // Render credentials form (step 1)
    const renderCredentialsForm = () => (
        <form onSubmit={handleCredentialsSubmit} className='space-y-4'>
            {/* Email */}
            <div>
                <label htmlFor="email" className='block text-sm font-medium text-gray-700'>Email</label>
                <input 
                    type='email'
                    id='email'
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className='w-full p-2 sm:p-3 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 text-sm sm:text-base'
                    placeholder="Enter your email"
                />
            </div>

            {/* Password */}
            <div>
                <label htmlFor="password" className='block text-sm font-medium text-gray-700'>Password</label>
                <input
                    type='password'
                    id='password'
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className='w-full p-2 sm:p-3 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 text-sm sm:text-base'
                    placeholder="Enter your password"
                />
            </div>

            {/* Error Message */}
            {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                    <div className="flex items-center">
                        <div className="flex-shrink-0">
                            <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <div className="ml-3">
                            <p className="text-sm font-medium text-red-800">{error}</p>
                        </div>
                        <div className="ml-auto pl-3">
                            <button
                                onClick={() => setError('')}
                                className="inline-flex text-red-400 hover:text-red-600 focus:outline-none"
                            >
                                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Success Message */}
            {successMessage && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                    <div className="flex items-center">
                        <div className="flex-shrink-0">
                            <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <div className="ml-3">
                            <p className="text-sm font-medium text-green-800">{successMessage}</p>
                        </div>
                        <div className="ml-auto pl-3">
                            <button
                                onClick={() => setSuccessMessage('')}
                                className="inline-flex text-green-400 hover:text-green-600 focus:outline-none"
                            >
                                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Submit Button */}
            <button
                type='submit'
                className='w-full p-2 sm:p-3 mt-4 bg-blue-500 text-white rounded-md hover:bg-blue-600 text-sm sm:text-base transition-colors duration-200'
                disabled={loading}
            >
                {loading ? "Authenticating..." : "Login"}
            </button>

            {/* Register and Forgot Password links */}
            <div className='mt-6 text-center'>
                <p className='text-xs sm:text-sm text-gray-600'>Don't have account? {' '}
                    <a href='/register' className='text-blue-500 hover:underline'>
                        Register Here
                    </a>
                </p>
                <p className='text-xs sm:text-sm text-gray-600 mt-2'>
                    <a href='/forgot-password' className='text-blue-500 hover:underline'>
                        Forgot Password?
                    </a>
                </p>
            </div>
        </form>
    );

    // Render OTP verification form (step 2)
    const renderOTPVerification = () => (
        <form onSubmit={handleVerifyOTP} className='space-y-6'>
            <p className='text-sm text-gray-600 text-center mb-4'>
                {isAdminLogin ? 
                    'Please enter your 6-digit admin verification code' : 
                    'Please enter the 6-digit verification code sent to'} 
                {!isAdminLogin && (
                    <>
                        <br />
                        <strong className="text-blue-600">{email}</strong>
                    </>
                )}
            </p>
            
            {/* Success Message */}
            {successMessage && (
                <div className='bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded text-sm'>
                    {successMessage}
                </div>
            )}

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
                        aria-label={`Digit ${index + 1} of verification code`}
                    />
                ))}
            </div>

            {/* Error Message */}
            {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                    <div className="flex items-center justify-center">
                        <div className="flex-shrink-0">
                            <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <div className="ml-3">
                            <p className="text-sm font-medium text-red-800 text-center">{error}</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Security note */}
            {isAdminLogin && (
                <p className='text-xs text-gray-500 text-center'>
                    This additional verification step helps protect your admin account. 
                    Only authorized administrators have access to valid verification codes.
                </p>
            )}

            {/* Submit Button */}
            <button
                type='submit'
                className={`w-full p-2 sm:p-3 mt-4 ${isAdminLogin ? 'bg-purple-600 hover:bg-purple-700' : 'bg-blue-500 hover:bg-blue-600'} text-white rounded-md text-sm sm:text-base transition-colors duration-200`}
                disabled={loading}
            >
                {loading ? "Verifying..." : "Verify & Login"}
            </button>

            {/* Resend OTP */}
            <div className='mt-4 text-center'>
                <button
                    type="button"
                    onClick={handleResendOTP}
                    className={`text-blue-500 hover:underline text-sm ${countdown > 0 ? 'cursor-not-allowed opacity-50' : ''}`}
                    disabled={countdown > 0 || loading}
                >
                    {countdown > 0 
                        ? `Request new code in ${countdown}s` 
                        : "Didn't receive the code? Resend"}
                </button>
            </div>
            
            {/* Back button */}
            <div className='mt-4 text-center'>
                <button
                    type="button"
                    onClick={handleBackToCredentials}
                    className='text-gray-600 hover:underline text-sm'
                >
                    &larr; Back to login
                </button>
            </div>
        </form>
    );

    return (
        <div className='flex justify-center items-center min-h-screen bg-gray-700 px-4 py-6 sm:px-0 text-black'>
            <div className='w-full max-w-md p-4 sm:p-8 justify-center items-center space-y-4 bg-white rounded-lg shadow-md'>
                <h2 className='text-xl sm:text-2xl font-semibold text-center mb-6'>
                    {currentStep === 'credentials' ? 'Login' : 
                     isAdminLogin ? 'Admin Verification' : 'Verification'}
                </h2>
                
                {currentStep === 'credentials' ? renderCredentialsForm() : renderOTPVerification()}
            </div>
        </div>
    );
};

export default Login;

import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { sendOTP } from '../api/authApi'

// Use backend URL from environment or default to relative path
const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';

const Register = () => {
    const [fullName, setFullName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [username, setUsername] = useState('') 
    const [success, setSuccess] = useState(false)
    
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()
   
    // Move authentication check to useEffect
    useEffect(() => {
        const sessionId = localStorage.getItem('sessionId');
        if (sessionId) {
            navigate('/exam-dashboard');
        }
    }, [navigate]);
    
    // Generate username from email (before @ symbol) or name (no spaces)
    const generateUsername = (name, email) => {
        if (email) {
            return email.split('@')[0].toLowerCase();
        }
        if (name) {
            return name.toLowerCase().replace(/\s+/g, '.');
        }
        return '';
    };
    
    // Update username when fullName or email changes
    const updateUsername = (newFullName, newEmail) => {
        const generatedUsername = generateUsername(newFullName || fullName, newEmail || email);
        setUsername(generatedUsername);
    };
    
    // Handle fullName change
    const handleFullNameChange = (e) => {
        const newFullName = e.target.value;
        setFullName(newFullName);
        updateUsername(newFullName, email);
    };
    
    // Handle email change
    const handleEmailChange = (e) => {
        const newEmail = e.target.value;
        setEmail(newEmail);
        updateUsername(fullName, newEmail);
    };
      
    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        // Basic validation
        if (!fullName.trim()) {
            setError('Full name is required');
            setLoading(false);
            return;
        }
        
        if (!email.includes('@')) {
            setError('Please enter a valid email address.');
            setLoading(false)
            return;
        }
        
        if (password.length < 6) {
            setError('Password must be at least 6 characters.');
            setLoading(false)
            return;
        }
        
        if (!username.trim()) {
            setError('Username is required');
            setLoading(false);
            return;
        }

        try {
            // Create request payload with username included
            const userData = {
                fullName: fullName,
                email: email,
                password: password,
                username: username
            }

            console.log('Registering user with data:', { ...userData, password: '****' });

            // Send request with headers as specified
            const response = await axios.post(
                `${API_BASE_URL}/api/auth/register`, 
                userData,
                {
                    headers: {
                        'Content-Type': 'application/json'
                    }
                }
            );
            
            console.log('Registration response:', response.data);
            
            // Extract the session ID from response
            const sessionId = 
                response.headers?.authorization || 
                response.data?.sessionId || 
                response.data?.user?.sessionId || 
                response.data?.user?._id;
                
            console.log('Extracted session ID:', sessionId);

            // Check for various success response formats
            const isSuccess = 
                (response.data && response.data.message === "User registered successfully") || 
                (response.data && response.data.success === true) ||
                (response.data && response.status === 'success') ||
                (response.data && response.data.user) ||
                (response.status >= 200 && response.status < 300);

            if (isSuccess) {
                setSuccess(true);
                
                try {
                    // Explicitly request an OTP after successful registration
                    console.log('Attempting to send OTP for email:', email);
                    await sendOTP(email);
                    console.log('OTP send request successful');
                } catch (otpError) {
                    console.error('Error sending OTP after registration:', otpError);
                    // Continue even if OTP sending fails - the verification page will try again
                }
                
                // Small delay before redirecting to make sure user sees success state
                setTimeout(() => {
                    // Redirect to OTP verification page
                    navigate('/verify-otp', { 
                        state: { 
                            email: email,
                            sessionId: sessionId
                        } 
                    });
                }, 500);
            } else if (response.data && response.data.message && response.data.message.toLowerCase().includes('verify')) {
                // If response indicates verification needed, go to OTP verification
                setSuccess(true);
                setTimeout(() => {
                    navigate('/verify-otp', { 
                        state: { 
                            email: email,
                            sessionId: sessionId
                        } 
                    });
                }, 500);
            } else {
                setError('Registration failed. Please try again.');
            }
        } catch (error) {
            console.error("Error registering user:", error);
            
            // Check if response indicates successful registration but needs verification
            const responseMessage = error.response?.data?.message || '';
            
            if (responseMessage.toLowerCase().includes('otp') || 
                responseMessage.toLowerCase().includes('verify') ||
                responseMessage.toLowerCase().includes('success')) {
                
                const sessionId = 
                    error.response?.headers?.authorization || 
                    error.response?.data?.sessionId || 
                    error.response?.data?.user?._id;
                
                setSuccess(true);
                
                try {
                    // Try to explicitly request an OTP
                    await sendOTP(email);
                } catch (otpError) {
                    console.error('Error sending OTP after registration error:', otpError);
                }
                
                // If we have a session ID, registration likely succeeded but needs verification
                setTimeout(() => {
                    navigate('/verify-otp', { 
                        state: { 
                            email: email,
                            sessionId: sessionId
                        } 
                    });
                }, 500);
                return;
            }
            
            if (error.response?.status === 400) {
                if (error.response.data.message && error.response.data.message.toLowerCase().includes('already exists')) {
                    setError("Email or username already exists. Please try different credentials.");
                } else {
                    setError(error.response.data.message || "Registration failed. Please check your information.");
                }
            } else if (error.response?.data?.error?.message) {
                setError(error.response.data.error.message); // Show the detailed validation error
            } else {
                setError(error.response?.data?.message || 'Registration failed. Server error.');
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className='flex justify-center items-center min-h-screen bg-gray-500 px-4 py-6 sm:px-0 text-black'>
            <div className='w-full max-w-md p-4 sm:p-8 justify-center items-center space-y-4 bg-white rounded-lg shadow-md'>
                <h2 className='text-xl sm:text-2xl font-semibold text-center mb-6'>
                    User Registration
                </h2>

                {success ? (
                    <div className="text-center p-4">
                        <div className="mb-4 text-green-500 text-5xl">✓</div>
                        <h3 className="text-lg font-medium text-green-600 mb-2">Registration Successful!</h3>
                        <p className="text-gray-600 mb-4">Redirecting to verification page...</p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className='space-y-4'>
                        {/* Full Name */}
                        <div>
                            <label htmlFor="fullName" className='block text-sm font-medium text-gray-700'>Full Name</label>
                            <input
                                type="text"
                                id="fullName"
                                value={fullName}
                                onChange={handleFullNameChange}
                                required
                                className='w-full p-2 sm:p-3 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base'
                                placeholder="Enter your full name"
                            />
                        </div>
                        
                        {/* Username field */}
                        <div>
                            <label htmlFor="username" className='block text-sm font-medium text-gray-700'>Username</label>
                            <input
                                type="text"
                                id="username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                required
                                className='w-full p-2 sm:p-3 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base'
                                placeholder="Enter username"
                            />
                            <p className="text-xs text-gray-500 mt-1">Username will be automatically generated but you can change it</p>
                        </div>

                        {/* Email */}
                        <div>
                            <label htmlFor="email" className='block text-sm font-medium text-gray-700'>Email</label>
                            <input
                                type="email"
                                id="email"
                                value={email}
                                onChange={handleEmailChange}
                                required
                                className='w-full p-2 sm:p-3 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base'
                                placeholder="Enter your email"
                            />
                        </div>

                        {/* Password */}
                        <div>
                            <label htmlFor="password" className='block text-sm font-medium text-gray-700'>Password</label>
                            <input
                                type="password"
                                id="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                className='w-full p-2 sm:p-3 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base'
                                placeholder="Enter your password"
                            />
                        </div>

                        {error && <p className="text-xs sm:text-sm text-red-500">{error}</p>}

                        {/* Register button */}
                        <button
                            type='submit'
                            className='w-full p-2 sm:p-3 mt-4 bg-blue-500 text-white rounded-md hover:bg-blue-600 text-sm sm:text-base transition-colors duration-200'
                            disabled={loading}
                        >
                            {loading ? "Registering..." : "Register"}
                        </button>
                    </form>
                )}

                <div className='mt-6 text-center'>
                    <p className='text-xs sm:text-sm text-gray-600'>Already have an account? {' '} 
                        <a href='/login' className='text-blue-500 hover:underline'>
                            Login here
                        </a>
                    </p>
                </div>
            </div>
        </div>
    )
}

export default Register



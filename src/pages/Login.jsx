import React, { useState, useEffect} from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { apiRequest } from '../config/api';
import { EndPOINTS } from '../config/endpoints';

// Use backend URL from environment or default to relative path
// const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || '';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        
        try {
            const response = await apiRequest(EndPOINTS.LOGIN , {
                email ,password
            })
    
            console.log("Login response:", response);
    
            const { sessionId, user } = response;
    
            if (!user || !sessionId) {
                throw new Error("Invalid response from server");
            }
            const expiryTime = Date.now() + 3600000;
            //  // 1 hour from now

            // const expiryTime = Date.now() + 600000;  // 10 minutes in milliseconds

            // Store user data and token (with sessionId as primary)
            localStorage.setItem("sessionId", sessionId);
            localStorage.setItem("token", sessionId); 
            localStorage.setItem('user', JSON.stringify(user));
            localStorage.setItem("expiryTime", expiryTime);
            // Force redirect with replace to ensure complete navigation
            if (user.isAdmin === true) {
                navigate('/admin', { replace: true });
            } else {
                navigate('/dashboard', { replace: true });
            }
            
        } catch (err) {
            console.error("Login error:", err);
            if (err.response?.status === 404) {
                setError("User not found. Please check your email.");
            } else if (err.response?.status === 401) {
                setError("Invalid password. Please try again.");
            } else {
                setError(err.response?.data?.message || "Login failed. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    };
    useEffect(() => {
    const sessionId = localStorage.getItem('sessionId');
    const user = JSON.parse(localStorage.getItem('user'));

    if (sessionId && user) {
        if (user.isAdmin === true) {
            navigate('/admin', { replace: true });
        } else {
            navigate('/dashboard', { replace: true });
        }
    }
}, [navigate]);

    return (
        <div className='flex justify-center items-center min-h-screen bg-gray-700 px-4 py-6 sm:px-0 text-black'>
            <div className='w-full max-w-md p-4 sm:p-8 justify-center items-center space-y-4 bg-white rounded-lg shadow-md'>
                <h2 className='text-xl sm:text-2xl font-semibold text-center mb-6'>Login</h2>
                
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

                    {/* Password */}
                    <div>
                        <label htmlFor="password" className='block text-sm font-medium text-gray-700'>Password</label>
                        <input
                            type='password'
                            id='password'
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className='w-full p-2 sm:p-3 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 text-gray-900 text-sm sm:text-base'
                            placeholder="Enter your password"
                        />
                    </div>

                    {/* Error Message */}
                    {error && <p className='text-red-500 text-sm'>{error}</p>}

                    {/* Submit Button */}
                    <button
                        type='submit'
                        className='w-full p-2 sm:p-3 mt-4 bg-blue-500 text-white rounded-md hover:bg-blue-600 text-sm sm:text-base transition-colors duration-200'
                        disabled={loading}
                    >
                        {loading ? "Logging in..." : "Login"}
                    </button>

                    {/* Register link */}
                    <div className='mt-6 text-center'>
                        <p className='text-xs sm:text-sm text-gray-600'>Don't have account? { ' '}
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
            </div>
        </div>
    )
}

export default Login

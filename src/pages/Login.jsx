import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { debugAuthStatus } from '../utils/authUtils';

// Use relative URLs to leverage the proxy
const API_BASE_URL = import.meta.env.VITE_BACKEND_URL;


const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [debug, setDebug] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setDebug('');
        
        try {
            const response = await axios.post(`${API_BASE_URL}/api/auth/login`, { email, password });
    
            console.log("Login response:", response); // See the structure here
    
            const { token, user } = response.data;
    
            if (!user) throw new Error("User data not received");
    
            localStorage.setItem("token", response.data.sessionId);
            localStorage.setItem('user', JSON.stringify(user));
                if (user.isAdmin === true) {
                    navigate('/admin');
                }
                else{
                    navigate('/dashboard')
                }
            
        } catch (err) {
            console.error("Login error:", err);
            setError(err.response?.data?.message || "Login failed. Please try again.");
        } finally {
            setLoading(false);
        }
    };
    

    return (
        <div className='flex justify-center min-h-screen bg-gray-700'>
            <div className='w-full max-w-md p-8 justify-center items-center m-4 space-y-4 bg-white rounded-lg shadow-md'>
                <h2 className='text-2xl font-semibold text-center'>Login</h2>
                
                {debug && (
                    <div className='p-2 bg-yellow-100 rounded text-xs mb-4'>
                        Debug Info: {debug}
                    </div>
                )}
                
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
                            className='w-full p-3 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 text-gray-900'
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
                            className='w-full p-3 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 text-gray-900'
                            placeholder="Enter your password"
                        />
                    </div>

                    {/* Error Message */}
                    {error && <p className='text-red-500'>{error}</p>}

                    {/* Submit Button */}
                    <button
                        type='submit'
                        className='w-full p-3 mt-1 bg-blue-500 text-white rounded-md hover:bg-blue-600'
                        disabled={loading}
                    >
                        {loading ? "Logging in..." : "Login"}
                    </button>

                    {/* Register link */}
                    <div className='mt-4 text-center'>
                        <p className='text-sm text-gray-600'>Don't have account? { ' '}
                            <a href='/register' className='text-blue-500'>
                                Register Here
                            </a>
                        </p>
                        <p className='text-sm text-gray-600 mt-2'>
                            Need an admin account? {' '}
                            <a href='/register-admin' className='text-blue-500'>
                                Register as admin
                            </a>
                        </p>
                    </div>
                </form>
            </div>
        </div>
    )
}

export default Login
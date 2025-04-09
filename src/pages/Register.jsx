import React, { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import axios from 'axios'

// Use backend URL from environment or default to relative path
const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || '';

const Register = () => {
    const [username, setUserName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [isAdmin, setIsAdmin] = useState(false)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()
    const location = useLocation()

    // Check if this is admin registration page
    const isAdminRegistration = location.pathname === '/register-admin'

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        // Basic validation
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

        try {
            const userData = {
                username,
                email,
                password,
                isAdmin: isAdminRegistration || isAdmin
            }

            console.log('Attempting registration with:', { email, username, isAdmin: isAdminRegistration || isAdmin });
            
            const response = await axios.post(`${API_BASE_URL}/api/auth/register`, userData);
            console.log('Registration response:', response.data);

            if (response.data) {
                alert(`${isAdminRegistration || isAdmin ? "Admin" : "User"} registration successful! Please login.`)
                navigate('/login')
            } else {
                setError('Registration failed. Please try again.')
            }
        } catch (error) {
            console.error("Error registering user:", error);
            
            if (error.response?.status === 400) {
                setError(error.response.data.message || "Username or email already exists. Please try different credentials.");
            } else {
                setError(error.response?.data?.message || 'Registration failed. Server error.');
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className='flex justify-center items-center min-h-screen bg-gray-500 px-4 py-6 sm:px-0'>
            <div className='w-full max-w-md p-4 sm:p-8 justify-center items-center space-y-4 bg-white rounded-lg shadow-md'>
                <h2 className='text-xl sm:text-2xl font-semibold text-center mb-6'>
                    {isAdminRegistration ? 'Admin Registration' : 'User Registration'}
                </h2>

                <form onSubmit={handleSubmit} className='space-y-4'>
                    {/* Username */}
                    <div>
                        <label htmlFor="username" className='block text-sm font-medium text-gray-700'>Username</label>
                        <input
                            type="text"
                            id="username"
                            value={username}
                            onChange={(e) => setUserName(e.target.value)}
                            required
                            className='w-full p-2 sm:p-3 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base'
                            placeholder="Enter your username"
                        />
                    </div>

                    {/* Email */}
                    <div>
                        <label htmlFor="email" className='block text-sm font-medium text-gray-700'>Email</label>
                        <input
                            type="email"
                            id="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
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

                    {/* Admin checkbox (only shown on regular register page) */}
                    {!isAdminRegistration && (
                        <div className="flex items-center my-2">
                            <input
                                type="checkbox"
                                id="isAdmin"
                                checked={isAdmin}
                                onChange={(e) => setIsAdmin(e.target.checked)}
                                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <label htmlFor="isAdmin" className="ml-2 block text-xs sm:text-sm text-gray-700">
                                Register as admin
                            </label>
                        </div>
                    )}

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

                <div className='mt-6 text-center'>
                    <p className='text-xs sm:text-sm text-gray-600'>Already have an account? {' '} 
                        <a href='/login' className='text-blue-500 hover:underline'>
                            Login here
                        </a>
                    </p>
                    {!isAdminRegistration ? (
                        <p className='text-xs sm:text-sm text-gray-600 mt-2'>
                            Need an admin account? {' '}
                            <a href='/register-admin' className='text-blue-500 hover:underline'>
                                Register as admin
                            </a>
                        </p>
                    ) : (
                        <p className='text-xs sm:text-sm text-gray-600 mt-2'>
                            Need a user account? {' '}
                            <a href='/register' className='text-blue-500 hover:underline'>
                                Register as user
                            </a>
                        </p>
                    )}
                </div>
            </div>
        </div>
    )
}

export default Register
import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { apiRequest } from '../../config/api'
import { EndPOINTS } from '../../config/endpoints'

// Use backend URL from environment or default to relative path


const AdminRegister = () => {
    const [username, setUserName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()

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
                isAdmin: true  // Explicitly set isAdmin to true
            }

            console.log('Attempting admin registration with:', { email, username, isAdmin: true });
            
            const response = await apiRequest(EndPOINTS.REGISTER, userData);
            console.log('Registration response:', response.data);

            if (response.data) {
                alert("Admin registration successful! Please login.")
                navigate('/login')
            } else {
                setError('Registration failed. Please try again.')
            }
        } catch (error) {
            console.error("Error registering admin:", error);
            
            if (error.response?.status === 400) {
                setError(error.response.data.message || "Username or email already exists. Please try different credentials.");
            } else {
                setError(error.response?.data?.message || 'Registration failed. Server error.')
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className='flex justify-center items-center min-h-screen bg-gray-600 px-4 py-6 sm:px-0'>
            <div className='w-full max-w-md p-4 sm:p-8 justify-center items-center space-y-4 bg-white rounded-lg shadow-md'>
                <h2 className='text-xl sm:text-2xl font-semibold text-center mb-6'>Admin Registration</h2>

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
                            placeholder="Enter admin username"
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
                            placeholder="Enter admin email"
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
                            placeholder="Enter admin password"
                        />
                    </div>

                    {error && <p className="text-xs sm:text-sm text-red-500">{error}</p>}

                    {/* Register button */}
                    <button
                        type='submit'
                        className='w-full p-2 sm:p-3 mt-4 bg-purple-600 text-white rounded-md hover:bg-purple-700 text-sm sm:text-base transition-colors duration-200'
                        disabled={loading}
                    >
                        {loading ? "Registering Admin..." : "Register as Admin"}
                    </button>
                </form>

                <div className='mt-6 text-center'>
                    <p className='text-xs sm:text-sm text-gray-600'>Already have an account? {' '} 
                        <a href='/login' className='text-blue-500 hover:underline'>
                            Login here
                        </a>
                    </p>
                    <p className='text-xs sm:text-sm text-gray-600 mt-2'>
                        Need a regular user account? {' '}
                        <a href='/register' className='text-blue-500 hover:underline'>
                            Register as user
                        </a>
                    </p>
                </div>
            </div>
        </div>
    )
}

export default AdminRegister 

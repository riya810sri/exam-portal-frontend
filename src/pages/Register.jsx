import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

// Use backend URL from environment or default to relative path
const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || '';

const Register = () => {
    const [fullName, setFullName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [username, setUsername] = useState('') // Add username state
    
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()
   
    const isAuthenticated = !!localStorage.getItem('token'); // or check user object
    if (isAuthenticated) {
        navigate('/exam-dashboard');
        return null; 
    }
    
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
            // Split fullName into firstName and lastName
            const nameParts = fullName.trim().split(/\s+/);
            const firstName = nameParts[0] || '';
            const lastName = nameParts.slice(1).join(' ') || '';
            
            const userData = {
                fullName,
                firstName,
                lastName,
                email,
                password,
                username,  // Include the username field
            }

            const response = await axios.post(`${API_BASE_URL}/api/auth/register`, userData);
            console.log('Registration response:', response.data);

            if (response.data && response.data.message === "User registered successfully") {
                alert("Registration successful! Please login.");
                navigate('/login');
            } else {
                setError('Registration failed. Please try again.');
            }
        } catch (error) {
            console.error("Error registering user:", error);
            
            if (error.response?.status === 400) {
                setError(error.response.data.message || "Email already exists. Please try different credentials.");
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
                    
                    {/* Username */}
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



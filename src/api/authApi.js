import axios from 'axios';
import { EndPOINTS } from '../config/endpoints';
import { apiRequest } from '../config/api';

const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000'; 

// User registration
export const registerUser = async (userData) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/api/auth/register`, userData);
    console.log('User registration response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Registration error:', error.response?.data || error.message);
    throw error;
  }
};

// Admin registration
export const registerAdmin = async (adminData) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/api/auth/register`, {
      username: adminData.username,
      email: adminData.email,
      password: adminData.password,
      isAdmin: true
    });
    return response.data;
  } catch (error) {
    console.error('Admin registration error:', error.response?.data || error.message);
    throw error;
  }
};

// User login
export const loginUser = async (credentials) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/api/auth/login`, credentials);
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Admin login - First step (credentials verification and OTP generation)
export const adminLoginInitiate = async (credentials) => {
  try {
    console.log('Initiating admin login for:', credentials.email);
    
    // Use apiRequest with the endpoint from EndPOINTS
    const response = await apiRequest(EndPOINTS.ADMIN_LOGIN_INITIATE, credentials);
    
    console.log('Admin login initiation response:', response);
    return response;
  } catch (error) {
    console.error('Admin login initiation error:', error.response?.data || error.message);
    throw error;
  }
};

// Admin login - Second step (OTP verification)
export const adminVerifyOTP = async (email, otp, preSessionId) => {
  try {
    // Enhanced logging for debugging
    console.log('Admin OTP verification params:', { 
      email, 
      otp, 
      preSessionId
    });
    
    // Ensure we have all required parameters
    if (!email || !otp || !preSessionId) {
      console.error('Missing required parameters for admin OTP verification');
      throw new Error('Missing required parameters for verification');
    }
    
    // Use direct axios call to have more control over the request structure
    const response = await axios.post(
      `${API_BASE_URL}/api/auth/admin/verify-otp`,
      { 
        email, 
        otp, 
        preSessionId 
      },
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log('Admin OTP verification successful:', response.data);
    return response.data;
  } catch (error) {
    // Enhanced error logging with structured details
    console.error('Admin OTP verification error:', {
      status: error.response?.status,
      statusText: error.response?.statusText,
      message: error.response?.data?.message || error.message,
      data: error.response?.data
    });
    throw error;
  }
};

// Verify OTP
export const verifyOTP = async (email, otp, sessionId) => {
  try {
    console.log('Verifying OTP:', { email, otp, sessionId });
    const response = await axios.post(
      `${API_BASE_URL}/api/auth/verify-otp`,
      { email, otp },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': sessionId
        }
      }
    );
    console.log('OTP verification response:', response.data);
    return response.data;
  } catch (error) {
    console.error('OTP verification error:', error.response?.data || error.message);
    throw error;
  }
};

// Resend OTP
export const resendOTP = async (email, sessionId) => {
  try {
    console.log('Resending OTP:', { email, sessionId });
    const response = await axios.post(
      `${API_BASE_URL}/api/auth/resend-otp`,
      { email },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': sessionId
        }
      }
    );
    console.log('Resend OTP response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Resend OTP error:', error.response?.data || error.message);
    throw error;
  }
};

// Request new OTP
export const requestNewOTP = async (email) => {
  try {
    console.log('Requesting new OTP for:', email);
    const response = await axios.post(
      `${API_BASE_URL}/api/auth/request-otp`,
      { email },
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );
    console.log('Request new OTP response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Request new OTP error:', error.response?.data || error.message);
    throw error;
  }
};

// Send OTP directly after registration
export const sendOTP = async (email) => {
  try {
    console.log('Sending OTP for:', email);
    const response = await axios.post(
      `${API_BASE_URL}/api/auth/send-otp`,
      { email },
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );
    console.log('Send OTP response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Send OTP error:', error.response?.data || error.message);
    throw error;
  }
};

// Request password reset
export const requestPasswordReset = async (email) => {
  try {
    console.log('Requesting password reset for:', email);
    const response = await axios.post(
      `${API_BASE_URL}/api/auth/forgot-password`,
      { email },
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );
    console.log('Password reset request response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Password reset request error:', error.response?.data || error.message);
    throw error;
  }
};

// Verify OTP for password reset
export const verifyPasswordResetOTP = async (email, otp) => {
  try {
    console.log('Verifying password reset OTP:', { email, otp });
    const response = await axios.post(
      `${API_BASE_URL}/api/auth/verify-reset-otp`,
      { email, otp },
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );
    console.log('Password reset OTP verification response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Password reset OTP verification error:', error.response?.data || error.message);
    throw error;
  }
};

// Resend OTP for password reset
export const resendPasswordResetOTP = async (email) => {
  try {
    console.log('Resending password reset OTP for:', email);
    const response = await axios.post(
      `${API_BASE_URL}/api/auth/resend-reset-otp`,
      { email },
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );
    console.log('Resend password reset OTP response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Resend password reset OTP error:', error.response?.data || error.message);
    throw error;
  }
};

// Reset password using token
export const resetPassword = async (resetData) => {
  try {
    console.log('Resetting password with token');
    const response = await axios.post(
      `${API_BASE_URL}/api/auth/reset-password`,
      resetData,
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );
    console.log('Password reset response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Password reset error:', error.response?.data || error.message);
    throw error;
  }
};

// Check if user is authenticated
export const isAuthenticated = () => {
  const sessionId = localStorage.getItem('sessionId');
  return !!sessionId;
};

// Check if user is admin
export const isAdmin = () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  return user.isAdmin === true;
};

// Logout user
export const logout = () => {
  localStorage.removeItem('sessionId');
  localStorage.removeItem('user');
};
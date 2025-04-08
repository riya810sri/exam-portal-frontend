import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000';

// User registration
export const registerUser = async (userData) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/api/auth/register`, {
      username: userData.username,
      email: userData.email,
      password: userData.password
    });
    return response.data;
  } catch (error) {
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
import axios from 'axios';

// Get backend URL from environment variables or use default
const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000';

// Create axios instance with default config
const api = axios.create({
  withCredentials: true, // This ensures cookies are sent with requests
  baseURL: API_BASE_URL // Using relative URL for proxy
});

// Add request interceptor to include Authorization header with sessionId
api.interceptors.request.use(
  (config) => {
    const sessionId = localStorage.getItem('sessionId');
    if (sessionId) {
      config.headers['Authorization'] = sessionId;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Create a new role
export const createRole = async (roleData) => {
  try {
    const response = await api.post('/api/roles/createRole', roleData);
    return response.data;
  } catch (error) {
    if (error.response?.status === 401) {
      throw new Error('Please login to perform this action');
    }
    throw error;
  }
};

// Assign a role to a user
export const assignRole = async (assignmentData) => {
  try {
    const response = await api.post('/api/roles/assignRole', assignmentData);
    return response.data;
  } catch (error) {
    if (error.response?.status === 401) {
      throw new Error('Please login to perform this action');
    }
    throw error;
  }
};

// Check if a user has a specific role
export const hasRole = async ({ userId, roleId }) => {
  try {
    const response = await api.get(`/api/roles/hasRole?userId=${userId}&roleId=${roleId}`);
    return response.data;
  } catch (error) {
    if (error.response?.status === 401) {
      throw new Error('Please login to perform this action');
    }
    throw error;
  }
};

// Get all users
export const getUsers = async () => {
  try {
    const response = await api.get('/api/users');
    return response.data;
  } catch (error) {
    if (error.response?.status === 401) {
      throw new Error('Please login to perform this action');
    }
    return [];
  }
};

// Get all roles
export const getRoles = async () => {
  try {
    // Add a timestamp to avoid caching
    const timestamp = new Date().getTime();
    const response = await api.get(`/api/roles?t=${timestamp}`);
    return response.data;
  } catch (error) {
    if (error.response?.status === 401) {
      throw new Error('Please login to perform this action');
    }
    return [];
  }
}; 
import axios from 'axios';

// Create axios instance with default config
const api = axios.create({
  withCredentials: true, // This ensures cookies are sent with requests
  baseURL: '/api' // Using relative URL for proxy
});

// Create a new role
export const createRole = async (roleData) => {
  try {
    const response = await api.post('/roles/createRole', roleData);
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
    const response = await api.post('/roles/assignRole', assignmentData);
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
    const response = await api.post('/roles/hasRole', { userId, roleId });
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
    const response = await api.get('/users');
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
    const response = await api.get('/roles');
    return response.data;
  } catch (error) {
    if (error.response?.status === 401) {
      throw new Error('Please login to perform this action');
    }
    return [];
  }
}; 
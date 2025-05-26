import { apiRequest } from '../config/api';
import { EndPOINTS } from '../config/endpoints';

// Create a new role
export const createRole = async (roleData) => {
  try {
    console.log('Creating role with data:', roleData);
    
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Please login to perform this action');
    }

    const response = await apiRequest(EndPOINTS.createRole, roleData, {
      headers: {
        'Authorization': `Bearer ${sessionId}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Role creation response:', response);
    return response;
  } catch (error) {
    console.error('Error creating role:', error);
    if (error.response?.status === 401 || error.response?.status === 403) {
      throw new Error('Please login to perform this action');
    }
    throw error;
  }
};

// Assign a role to a user
export const assignRole = async (assignmentData) => {
  try {
    console.log('Assigning role with data:', assignmentData);
    
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Please login to perform this action');
    }

    const response = await apiRequest(EndPOINTS.assignRole, assignmentData, {
      headers: {
        'Authorization': `Bearer ${sessionId}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Role assignment response:', response);
    return response;
  } catch (error) {
    console.error('Error assigning role:', error);
    if (error.response?.status === 401 || error.response?.status === 403) {
      throw new Error('Please login to perform this action');
    }
    throw error;
  }
};

// Get all roles
export const getRoles = async () => {
  try {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Please login to perform this action');
    }

    // Add a timestamp to avoid caching
    const timestamp = new Date().getTime();
    const response = await apiRequest(EndPOINTS.getAllRoles, null, {
      headers: {
        'Authorization': `Bearer ${sessionId}`,
      },
      params: { t: timestamp }
    });
    
    console.log('Get roles response:', response);
    return response.roles || response;
  } catch (error) {
    console.error('Error getting roles:', error);
    if (error.response?.status === 401 || error.response?.status === 403) {
      throw new Error('Please login to perform this action');
    }
    return [];
  }
};

// Get role by ID
export const getRoleById = async (roleId) => {
  try {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Please login to perform this action');
    }

    const response = await apiRequest(EndPOINTS.getRoleById(roleId), null, {
      headers: {
        'Authorization': `Bearer ${sessionId}`,
      }
    });
    
    console.log('Get role by ID response:', response);
    return response.role || response;
  } catch (error) {
    console.error('Error getting role by ID:', error);
    if (error.response?.status === 401 || error.response?.status === 403) {
      throw new Error('Please login to perform this action');
    }
    throw error;
  }
};

// Update role
export const updateRole = async (roleId, roleData) => {
  try {
    console.log('Updating role with data:', roleData);
    
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Please login to perform this action');
    }

    const response = await apiRequest(EndPOINTS.updateRole(roleId), roleData, {
      headers: {
        'Authorization': `Bearer ${sessionId}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Role update response:', response);
    return response;
  } catch (error) {
    console.error('Error updating role:', error);
    if (error.response?.status === 401 || error.response?.status === 403) {
      throw new Error('Please login to perform this action');
    }
    throw error;
  }
};

// Delete role
export const deleteRole = async (roleId) => {
  try {
    console.log('Deleting role with ID:', roleId);
    
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Please login to perform this action');
    }

    const response = await apiRequest(EndPOINTS.deleteRole(roleId), null, {
      headers: {
        'Authorization': `Bearer ${sessionId}`,
      }
    });
    
    console.log('Role deletion response:', response);
    return response;
  } catch (error) {
    console.error('Error deleting role:', error);
    if (error.response?.status === 401 || error.response?.status === 403) {
      throw new Error('Please login to perform this action');
    }
    throw error;
  }
};

// Check if a user has a specific role
export const hasRole = async ({ userId, roleId }) => {
  try {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Please login to perform this action');
    }

    // Validate required parameters
    if (!userId || !roleId) {
      throw new Error('userId and roleId are required');
    }

    console.log('Checking role with params:', { userId, roleId });

    const response = await apiRequest({
      url: `${EndPOINTS.hasRole.url}?userId=${userId}&roleId=${roleId}`,
      method: 'GET'
    }, null, {
      headers: {
        'Authorization': sessionId, // Direct session ID without Bearer prefix to match CURL request
        'Accept': '*/*',
        'Content-Type': 'application/json'
      }
    });
    
    console.log('HasRole response:', response);
    return response;
  } catch (error) {
    console.error('Error checking role:', error);
    
    // Handle specific error status codes based on CURL examples
    if (error.response?.status === 401) {
      const errorMessage = error.response?.data?.message || 'Please login to perform this action';
      throw new Error(errorMessage);
    }
    
    if (error.response?.status === 400) {
      const errorMessage = error.response?.data?.message || 'userId and roleId are required';
      throw new Error(errorMessage);
    }
    
    if (error.response?.status === 404) {
      const errorMessage = error.response?.data?.message || 'User or role not found';
      throw new Error(errorMessage);
    }
    
    if (error.response?.status === 500) {
      const errorMessage = error.response?.data?.message || 'Failed to check user role';
      throw new Error(errorMessage);
    }
    
    // Default error handling
    throw new Error(error.response?.data?.message || error.message || 'Failed to check role');
  }
};

// Get all users
export const getUsers = async () => {
  try {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Please login to perform this action');
    }

    const response = await apiRequest(EndPOINTS.getAllUsers, null, {
      headers: {
        'Authorization': `Bearer ${sessionId}`,
      }
    });
    
    console.log('Get users response:', response);
    return response.users || response;
  } catch (error) {
    console.error('Error getting users:', error);
    if (error.response?.status === 401 || error.response?.status === 403) {
      throw new Error('Please login to perform this action');
    }
    return [];
  }
};

// Get single user with assigned roles
export const getUserWithRoles = async (userId) => {
  try {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Please login to perform this action');
    }

    const response = await apiRequest(EndPOINTS.getUserWithRoles(userId), null, {
      headers: {
        'Authorization': `Bearer ${sessionId}`, // Using Bearer prefix for backend compatibility
        'Accept': '*/*',
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Get user with roles response:', response);
    return response;
  } catch (error) {
    console.error('Error getting user with roles:', error);
    
    if (error.response?.status === 401) {
      throw new Error('Please login to perform this action');
    }
    
    if (error.response?.status === 404) {
      throw new Error('User not found');
    }
    
    if (error.response?.status === 500) {
      throw new Error('Failed to fetch user roles');
    }
    
    throw new Error(error.response?.data?.message || error.message || 'Failed to get user roles');
  }
};

// Get all users with their assigned roles (Admin only)
export const getAllUsersWithRoles = async () => {
  try {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Please login to perform this action');
    }

    const response = await apiRequest(EndPOINTS.getAllUsersWithRoles, null, {
      headers: {
        'Authorization': `Bearer ${sessionId}`, // Using Bearer prefix for backend compatibility
        'Accept': '*/*',
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Get all users with roles response:', response);
    return response;
  } catch (error) {
    console.error('Error getting all users with roles:', error);
    
    if (error.response?.status === 401) {
      throw new Error('Please login to perform this action');
    }
    
    if (error.response?.status === 403) {
      throw new Error('Forbidden: Admin access required');
    }
    
    throw new Error(error.response?.data?.message || error.message || 'Failed to get users with roles');
  }
};
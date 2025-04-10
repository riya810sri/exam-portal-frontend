/**
 * Authentication utility functions
 */

// Get the current user from localStorage
export const getCurrentUser = () => {
  try {
    const userJson = localStorage.getItem('user');
    if (!userJson) return null;
    return JSON.parse(userJson);
  } catch (e) {
    console.error('Error parsing user data:', e);
    return null;
  }
};

// Check if a user is authenticated
export const isAuthenticated = () => {
  // First check for sessionId, then fall back to token if needed
  const sessionId = localStorage.getItem('sessionId');
  if (sessionId) return true;
  
  // For compatibility with any code that might be using token
  return !!localStorage.getItem('token');
};

// Check if a user is an admin
export const isAdmin = () => {
  try {
    const user = getCurrentUser();
    if (!user) return false;
    
    // Handle all possible isAdmin formats (boolean, string, undefined)
    if (typeof user.isAdmin === 'boolean') {
      return user.isAdmin === true;
    } else if (typeof user.isAdmin === 'string') {
      return user.isAdmin === 'true';
    } else if (typeof user.isAdmin === 'number') {
      return user.isAdmin === 1;
    }
    
    return false;
  } catch (e) {
    console.error('Error checking admin status:', e);
    return false;
  }
};

// Debug authentication status
export const debugAuthStatus = () => {
  console.group('Authentication Status Debug');
  
  try {
    const sessionId = localStorage.getItem('sessionId');
    const token = localStorage.getItem('token');
    const userJson = localStorage.getItem('user');
    
    console.log('sessionId exists:', !!sessionId);
    console.log('token exists:', !!token);
    console.log('user data exists:', !!userJson);
    
    if (userJson) {
      const user = JSON.parse(userJson);
      console.log('User data:', user);
      console.log('isAdmin value:', user.isAdmin);
      console.log('isAdmin type:', typeof user.isAdmin);
      console.log('isAdmin === true:', user.isAdmin === true);
      
      if (typeof user.isAdmin === 'string') {
        console.log('String isAdmin === "true":', user.isAdmin === "true");
      }
    }
  } catch (e) {
    console.error('Error in debug:', e);
  }
  
  console.groupEnd();
  
  return {
    isAuthenticated: isAuthenticated(),
    isAdmin: isAdmin(),
    user: getCurrentUser()
  };
}; 
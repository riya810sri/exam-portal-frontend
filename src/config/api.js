// config/api.js
export const apiRequest = async (endpoint, data = null, headers = {}) => {
    const BASE_URL = import.meta.env.VITE_BACKEND_URL || '';

    const options = {
      method: endpoint.method,
      headers: {
        "Content-Type": "application/json",
        ...headers,
      },
    };
  
    if (data) {
      options.body = JSON.stringify(data);
    }
  
    try {
      const response = await fetch( endpoint.url, options);
      const result = await response.json();
      if (!response.ok) {
        throw { status: response.status, message: result?.message || 'Request failed' };
      }
  
      return result;
    } catch (error) {
      console.error("API Request Error:", error);
      throw error;
    }
  };
  
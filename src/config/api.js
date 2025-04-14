// config/api.js
//export const apiRequest = async (endpoint, body = null, options = {}) => {
  //  const BASE_URL = import.meta.env.VITE_BACKEND_URL || '';

  //  const fetchOptions = {
  //    method: endpoint.method,
    //  headers: {
   //     "Content-Type": "application/json",
   //     ...(options.headers || {})
  //    },
 //     ...(body ? { body: JSON.stringify(body) } : {})
//    };
  
    // if (data) {
    //   options.body = JSON.stringify(data);
    // }
  
  //  try {
  //    const response = await fetch( endpoint.url, fetchOptions);
  //    const result = await response.json();
 //     if (!response.ok) {
 //       throw { status: response.status, message: result?.message || 'Request failed' };
  //    }
  
 //     return result;
  //  } catch (error) {
  //    console.error("API Request Error:", error);
 //     throw error;
//    }
//  };


// config/api.js
export const apiRequest = async (endpoint, data = null, headers = {}) => {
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
    const response = await fetch(endpoint.url, options);
    const result = await response.json();
    return result;
  } catch (error) {
    console.error("API Request Error:", error);
    throw error;
  }
};

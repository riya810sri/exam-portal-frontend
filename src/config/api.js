
export const apiRequest = async (endpoint, data = null, headers = {}) => {
  const token = localStorage.getItem("token");
  console.log(token , "Token from api");
  
  const options = {
    method: endpoint.method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  };

  if (data && endpoint.method !== "GET" && endpoint.method !== "HEAD") {
    options.body = JSON.stringify(data);
  }

  try {
    const response = await fetch(endpoint.url, options);
    console.log("Response from api ",response);
    if (!response.ok) {
      const errorDetails = await response.json(); // Get error details from the response
      throw new Error(errorDetails.message || 'Failed to fetch data.');
    }
    const result = await response.json();
    return result;
  } catch (error) {
    console.error("API Request Error:", error);
    throw error;
  }
};

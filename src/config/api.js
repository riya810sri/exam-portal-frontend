export const apiRequest = async (endpoint, data = null, headers = {}) => {
  const token = localStorage.getItem("token");
  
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

  console.log(`Making ${endpoint.method} request to: ${endpoint.url}`);

  try {
    const response = await fetch(endpoint.url, options);
    console.log("Response status:", response.status);
    
    // For exam results endpoint, treat any response as successful
    if (endpoint.url.includes('/result') && response.status !== 404) {
      try {
        const result = await response.json();
        console.log("Exam result data:", result);
        return result;
      } catch (jsonError) {
        console.error("Error parsing JSON:", jsonError);
        return { message: "Exam result is being processed" };
      }
    }
    
    // For other endpoints, handle errors normally
    if (!response.ok) {
      try {
        const errorDetails = await response.json();
        throw new Error(errorDetails.message || `Failed with status ${response.status}`);
      } catch (jsonError) {
        throw new Error(`Failed with status ${response.status}: ${response.statusText}`);
      }
    }
    
    const result = await response.json();
    return result;
  } catch (error) {
    console.error("API Request Error:", error);
    throw error;
  }
};

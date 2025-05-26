export const apiRequest = async (endpoint, data = null, headers = {}) => {
 
  const sessionId = localStorage.getItem("sessionId");

  // Build URL with query parameters if they exist
  let url = endpoint.url;
  
  // Handle params if explicitly passed as an endpoint property
  if (endpoint.params && Object.keys(endpoint.params).length > 0) {
    try {
      const searchParams = new URLSearchParams();
      Object.keys(endpoint.params).forEach(key => {
        if (endpoint.params[key] !== undefined && endpoint.params[key] !== null && endpoint.params[key] !== '') {
          searchParams.append(key, String(endpoint.params[key]));
        }
      });
      if (searchParams.toString()) {
        url += (url.includes('?') ? '&' : '?') + searchParams.toString();
      }
    } catch (err) {
      console.error('Error building URL parameters:', err);
    }
  }

  const options = {
    method: endpoint.method,
    headers: {
      "Content-Type": "application/json",
      ...(sessionId ? { Authorization: sessionId } : {}),
      ...headers,
    },
  };
  console.log("Final request headers:", options.headers);
  console.log("Final URL with params:", url);

  if (data && endpoint.method !== "GET" && endpoint.method !== "HEAD") {
    options.body = JSON.stringify(data);
  }

  console.log(`Making ${endpoint.method} request to: ${url}`);

  try {
    const response = await fetch(url, options);
    console.log("Response status:", response.status);
    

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
    

    if (!response.ok) {
      try {
        const errorDetails = await response.json();
        throw new Error(errorDetails.message || `Failed with status ${response.status}`);
      } catch (jsonError) {
        throw new Error(`Failed with status ${response.status}: ${response.statusText}`);
      }
    }
    
    const result = await response.json();
    console.log("RESULT from API ",result);
    
    return result;
  } catch (error) {
    console.error("API Request Error:", error);
    throw error;
  }
};

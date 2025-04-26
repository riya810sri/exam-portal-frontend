export const apiRequest = async (endpoint, data = null, customOptions = {}) => {
 
  const sessionId = localStorage.getItem("sessionId");

  const options = {
    method: endpoint.method,
    headers: {
      "Content-Type": "application/json",
      ...(sessionId ? { Authorization: sessionId } : {}),
      ...(customOptions.headers || {}),
    },
  };
  console.log("Final request headers:", options.headers);

  if (data && endpoint.method !== "GET" && endpoint.method !== "HEAD") {
    options.body = JSON.stringify(data);
  }

  console.log(`Making ${endpoint.method} request to: ${endpoint.url}`);

  try {
    const response = await fetch(endpoint.url, options);
    console.log("Response status:", response.status);
    
    // Special handling for exam result endpoint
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

    // Special handling for my-exams endpoint
    if (endpoint.url.includes('/my-exams') && response.status === 401) {
      console.warn("Unauthorized access to my-exams endpoint, session may have expired");
      return { message: "Session expired. Please log in again.", summary: {} };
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
    console.log("RESULT from API ", result);
    
    return result;
  } catch (error) {
    console.error("API Request Error:", error);
    throw error;
  }
};

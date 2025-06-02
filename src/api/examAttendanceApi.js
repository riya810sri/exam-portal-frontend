import axios from 'axios';
import { EndPOINTS } from '../config/endpoints';
import { apiRequest } from '../config/api';

// Define the API base URL using the same source as endpoints.js
const API_BASE_URL = import.meta.env.VITE_BACKEND_URL;

// Helper function to check for maximum attempts error
const handleMaxAttemptsError = (error) => {
  if (error.response && error.response.data) {
    // Check specifically for maximum attempts message
    if (error.response.data.message && error.response.data.message.includes("Maximum attempts reached")) {
      return {
        error: true,
        maxAttemptsReached: true,
        ...error.response.data
      };
    }
    // Return the error data instead of throwing it so the component can handle it
    return {
      error: true,
      ...error.response.data
    };
  }
  throw error;
};

// API service for exam attendance
const examAttendanceApi = {
  // Cancel in-progress attempt before starting a new one
  cancelInProgressAttempt: async (examId) => {
    try {
      console.log('Attempting to cancel in-progress attempt for exam:', examId);
      const sessionId = localStorage.getItem('sessionId');
      
      if (!sessionId) {
        throw new Error('No authentication token found');
      }
      
      // Make a dedicated request to cancel in-progress attempts
      const response = await apiRequest(
        EndPOINTS.cancelInProgressAttempt(examId), 
        null,
        {
          headers: {
            Authorization: sessionId,
            'Content-Type': 'application/json'
          }
        }
      );
      
      console.log('Successfully canceled in-progress attempt:', response);
      return response;
    } catch (error) {
      // Non-critical error - just log it and continue
      console.log('Note: Cancel attempt status:', error.message);
      return { status: 'attempted', message: 'Cancel attempt operation completed' };
    }
  },

  // Start new attempt using dedicated endpoint
  startNewAttempt: async (examId) => {
    try {
      console.log('Starting new attempt for exam:', examId);
      const sessionId = localStorage.getItem('sessionId');
      
      if (!sessionId) {
        throw new Error('No authentication token found');
      }
      
      // First cancel any in-progress attempts to avoid DuplicateKeyError
      await examAttendanceApi.cancelInProgressAttempt(examId);
      
      // Then use the dedicated endpoint for new attempts
      const response = await apiRequest(
        {
          url: `${API_BASE_URL}/api/exam-attendance/${examId}/new-attempt`,
          method: 'GET'
        },
        null,
        {
          headers: {
            Authorization: sessionId
          }
        }
      );
      
      console.log('New attempt successfully started:', response);
      return response;
    } catch (error) {
      console.error('Error starting new attempt:', error);
      return handleMaxAttemptsError(error);
    }
  },

  // Get exam details with intelligent error handling
  getExamDetails: async (examId, isNewAttempt = false) => {
    try {
      console.log(`Fetching exam details: examId=${examId}, isNewAttempt=${isNewAttempt}`);
      const sessionId = localStorage.getItem('sessionId');
      
      if (!sessionId) {
        throw new Error('No authentication token found');
      }
      
      // If this is a new attempt, use the dedicated endpoint first
      if (isNewAttempt) {
        try {
          // First cancel any in-progress attempts
          await examAttendanceApi.cancelInProgressAttempt(examId);
          // Then initialize the new attempt
          const newAttemptResponse = await examAttendanceApi.startNewAttempt(examId);
          console.log('New attempt initialization successful:', newAttemptResponse);
        } catch (err) {
          console.error('Failed to initialize new attempt:', err);
          // Continue with normal flow if new attempt initialization fails
        }
      }
      
      const endpoint = EndPOINTS.examDetails(examId);
      
      const response = await apiRequest(
        endpoint,
        null,
        {
          headers: {
            Authorization: sessionId
          }
        }
      );
      
      return { data: response };
    } catch (error) {
      console.error('Error fetching exam details:', error);
      return handleMaxAttemptsError(error);
    }
  },

  // Fetch questions for exam attendance with pagination
  fetchExamQuestions: async (examId, page = 1, limit = 1, newAttempt = false) => {
    try {
      // If this is a regular attempt, try to cancel any in-progress attempts first
      if (!newAttempt) {
        await examAttendanceApi.cancelInProgressAttempt(examId);
      }
      
      console.log(`Fetching exam questions (page ${page})`);
      const response = await axios.get(`/api/exam-attendance/${examId}/attend`, {
        params: { page, limit, newAttempt }
      });
      return response.data;
    } catch (error) {
      // Handle DuplicateKeyError specifically
      if (error.response?.data?.error === 'DuplicateKeyError' || 
          (error.response?.data?.message && error.response.data.message.includes("already have an attempt"))) {
        console.error('Duplicate attempt error detected, attempting recovery');
        
        // Try to cancel the in-progress attempt and retry
        try {
          await examAttendanceApi.cancelInProgressAttempt(examId);
          
          // Retry the original request after canceling
          const retryResponse = await axios.get(`/api/exam-attendance/${examId}/attend`, {
            params: { page, limit, newAttempt }
          });
          console.log('Recovery successful after canceling in-progress attempt');
          return retryResponse.data;
        } catch (retryError) {
          console.error('Error on retry after cancellation:', retryError);
          return handleMaxAttemptsError(retryError);
        }
      }
      
      // Use the helper function to handle other errors consistently
      return handleMaxAttemptsError(error);
    }
  },

  // Get a specific exam question - used by AttendExam.jsx
  getExamQuestion: async (examId, pageNumber, isNewAttempt = false) => {
    try {
      console.log(`Getting exam question (page ${pageNumber}) with newAttempt=${isNewAttempt}`);
      const sessionId = localStorage.getItem('sessionId');
      
      if (!sessionId) {
        throw new Error('No authentication token found');
      }
      
      // If this is the first request on a new attempt, initialize it first
      if (isNewAttempt && pageNumber === 1) {
        try {
          // First cancel any in-progress attempts
          await examAttendanceApi.cancelInProgressAttempt(examId);
          // Then initialize the new attempt
          await examAttendanceApi.startNewAttempt(examId);
        } catch (err) {
          console.error('Failed to initialize new attempt before fetching question:', err);
          // Continue with normal flow if new attempt initialization fails
        }
      }
      
      // Construct the endpoint
      const endpoint = {
        url: EndPOINTS.examAttend(examId, pageNumber, 1).url,
        method: EndPOINTS.examAttend(examId, pageNumber, 1).method
      };
      
      // Handle DuplicateKeyError specifically
      try {
        const response = await apiRequest(
          endpoint,
          null,
          {
            headers: {
              Authorization: sessionId
            }
          }
        );
        
        return response;
      } catch (error) {
        // Handle DuplicateKeyError specifically
        if (error.response?.data?.error === 'DuplicateKeyError' &&
            error.response?.data?.message?.includes("already have an attempt")) {
          
          console.error('DuplicateKeyError detected, attempting recovery:', error.response.data);
          
          // Try to cancel the existing attempt and retry
          await examAttendanceApi.cancelInProgressAttempt(examId);
          
          // If this was supposed to be a new attempt, initialize it again
          if (isNewAttempt) {
            await examAttendanceApi.startNewAttempt(examId);
          }
          
          // Retry the original request after cleanup
          const retryResponse = await apiRequest(
            endpoint,
            null,
            {
              headers: {
                Authorization: sessionId
              }
            }
          );
          
          console.log('Successfully recovered from DuplicateKeyError');
          return retryResponse;
        }
        
        throw error; // Re-throw if it's not a DuplicateKeyError
      }
    } catch (error) {
      console.error('Error fetching exam question:', error);
      return handleMaxAttemptsError(error);
    }
  },

  // Submit answer for a question
  submitAnswer: async (examId, questionId, selectedAnswer, isNewAttempt = false) => {
    try {
      console.log(`Submitting answer: examId=${examId}, questionId=${questionId}`);
      const sessionId = localStorage.getItem('sessionId');
      
      if (!sessionId) {
        throw new Error('No authentication token found');
      }
      
      const response = await apiRequest(
        EndPOINTS.answerSubmit(examId),
        {
          questionId,
          selectedAnswer
        },
        {
          headers: {
            Authorization: sessionId,
            'Content-Type': 'application/json'
          }
        }
      );
      
      return response;
    } catch (error) {
      console.error('Error submitting answer:', error);
      return handleMaxAttemptsError(error);
    }
  },

  // Complete the exam
  completeExam: async (examId, isNewAttempt = false) => {
    try {
      console.log(`Completing exam: examId=${examId}`);
      const sessionId = localStorage.getItem('sessionId');
      
      if (!sessionId) {
        throw new Error('No authentication token found');
      }
      
      const response = await apiRequest(
        EndPOINTS.completeExam(examId),
        null,
        {
          headers: {
            Authorization: sessionId,
            'Content-Type': 'application/json'
          }
        }
      );
      
      return response;
    } catch (error) {
      console.error('Error completing exam:', error);
      return handleMaxAttemptsError(error);
    }
  },

  // Get attempt history for an exam
  getAttemptHistory: async (examId) => {
    try {
      console.log(`Fetching attempt history: examId=${examId}`);
      const sessionId = localStorage.getItem('sessionId');
      
      if (!sessionId) {
        throw new Error('No authentication token found');
      }
      
      const response = await apiRequest(
        EndPOINTS.examAttempts(examId),
        null,
        {
          headers: {
            Authorization: sessionId
          }
        }
      );
      
      return { data: response };
    } catch (error) {
      console.error('Error fetching attempt history:', error);
      return handleMaxAttemptsError(error);
    }
  },

  // Get exam results
  getExamResults: async (examId, isNewAttempt = false) => {
    try {
      // Pass isNewAttempt parameter to the results endpoint if needed
      const endpoint = isNewAttempt ? 
        { ...EndPOINTS.examResult(examId), url: `${EndPOINTS.examResult(examId).url}?newAttempt=true` } : 
        EndPOINTS.examResult(examId);
        
      const sessionId = localStorage.getItem('sessionId');
      
      if (!sessionId) {
        throw new Error('No authentication token found');
      }
      
      const response = await apiRequest(
        endpoint,
        null,
        {
          headers: {
            Authorization: sessionId
          }
        }
      );
      
      return response;
    } catch (error) {
      console.error('Error fetching exam results:', error);
      return handleMaxAttemptsError(error);
    }
  },
  
  // Get user's exam history and summary
  getMyExams: async () => {
    try {
      const sessionId = localStorage.getItem('sessionId');
      if (!sessionId) {
        throw new Error('No authentication token found');
      }
      
      console.log('Fetching exam history with proper authentication');
      // Use the apiRequest function with explicit authorization
      const data = await apiRequest(
        EndPOINTS.myExams,
        null,
        {
          headers: {
            Authorization: sessionId
          }
        }
      );
      console.log('Received exam data:', data);
      return data;
    } catch (error) {
      console.error('Error fetching exam history:', error);
      throw error;
    }
  },
  
  // Get detailed exam history with filtering options
  getMyExamHistory: async (params = {}) => {
    try {
      console.log('Fetching detailed exam history');
      const sessionId = localStorage.getItem('sessionId');
      
      if (!sessionId) {
        throw new Error('No authentication token found');
      }
      
      // Use the apiRequest function which automatically handles authentication
      const data = await apiRequest(
        {
          ...EndPOINTS.myExamHistory,
          params
        },
        null,
        {
          headers: {
            Authorization: sessionId
          }
        }
      );
      console.log('Received detailed exam history:', data);
      return data;
    } catch (error) {
      console.error('Error fetching detailed exam history:', error);
      throw error;
    }
  },
  
  // Get all users' exam history (admin only)
  getAdminExamHistory: async (params = {}) => {
    try {
      console.log('Fetching admin exam history with params:', params);
      const sessionId = localStorage.getItem('sessionId');
      
      if (!sessionId) {
        throw new Error('No authentication token found');
      }
      
      // Clean up empty parameters to avoid sending undefined values
      const cleanParams = {};
      Object.keys(params).forEach(key => {
        if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
          cleanParams[key] = params[key];
        }
      });
      
      console.log('Clean params for API request:', cleanParams);
      
      // Build the URL with query parameters directly
      let url = EndPOINTS.adminExamHistory.url;
      if (Object.keys(cleanParams).length > 0) {
        const searchParams = new URLSearchParams();
        Object.keys(cleanParams).forEach(key => {
          searchParams.append(key, cleanParams[key]);
        });
        url += `?${searchParams.toString()}`;
      }
      
      // Use the apiRequest function with admin endpoint
      const data = await apiRequest(
        {
          url: url,
          method: EndPOINTS.adminExamHistory.method
        },
        null,
        {
          headers: {
            Authorization: sessionId,
            'Content-Type': 'application/json'
          }
        }
      );
      
      console.log('Admin exam history received successfully');
      return data;
    } catch (error) {
      console.error('Error fetching admin exam history:', error);
      if (error.response?.status === 403) {
        throw new Error('Access denied. Admin privileges required.');
      }
      throw error;
    }
  },

  // Send security monitoring events to the server
  sendSecurityEvent: async (examId, eventType, eventData) => {
    try {
      console.log(`Sending security event: ${eventType} for exam ${examId}`);
      const sessionId = localStorage.getItem('sessionId');
      
      if (!sessionId) {
        throw new Error('No authentication token found');
      }
      
      const response = await apiRequest(
        {
          url: `${API_BASE_URL}/api/exam-attendance/${examId}/security-event`,
          method: 'POST'
        },
        {
          eventType,
          eventData,
          timestamp: new Date().toISOString()
        },
        {
          headers: {
            Authorization: sessionId,
            'Content-Type': 'application/json'
          }
        }
      );
      
      return response;
    } catch (error) {
      console.error('Error sending security event:', error);
      // Non-critical error - just log it and continue
      return { status: 'error', message: 'Failed to send security event' };
    }
  }
};

export default examAttendanceApi;
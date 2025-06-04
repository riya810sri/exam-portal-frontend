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
      console.log('🚀 [FIXED] Starting new attempt for exam:', examId);
      const sessionId = localStorage.getItem('sessionId');
      
      if (!sessionId) {
        throw new Error('No authentication token found');
      }
      
      // First cancel any in-progress attempts to avoid DuplicateKeyError
      await examAttendanceApi.cancelInProgressAttempt(examId);
      
      // Then use the dedicated endpoint for new attempts
      console.log('🎯 [FIXED] Calling /new-attempt endpoint ONCE');
      const response = await apiRequest(
        EndPOINTS.examNewAttempt(examId),
        null,
        {
          headers: {
            Authorization: sessionId
          }
        }
      );
      
      console.log('✅ [FIXED] New attempt successfully started:', response);
      return response;
    } catch (error) {
      console.error('Error starting new attempt:', error);
      return handleMaxAttemptsError(error);
    }
  },

  /**
   * Get exam details for attendance
   * @param {string} examId - The exam ID
   * @param {boolean} newAttempt - Whether this is a new attempt
   * @returns {Promise} Promise object with exam details
   */
  getExamDetails: async (examId, newAttempt = false) => {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }
    
    try {
      // Construct the URL with newAttempt parameter if needed
      const endpoint = newAttempt
        ? { 
            ...EndPOINTS.examAttendence(examId),
            url: `${EndPOINTS.examAttendence(examId).url}?newAttempt=true`
          }
        : EndPOINTS.examAttendence(examId);
      
      const response = await apiRequest(endpoint, null, {
        headers: {
          Authorization: sessionId
        }
      });
      
      return { data: response };
    } catch (error) {
      console.error('Error fetching exam details:', error);
      throw error;
    }
  },

  /**
   * Fetch exam questions for a specific page
   * @param {string} examId - The exam ID
   * @param {number} page - Page number
   * @param {number} limit - Number of questions per page
   * @param {boolean} newAttempt - Whether this is a new attempt
   * @returns {Promise} Promise object with question data
   */
  fetchExamQuestions: async (examId, page = 1, limit = 1, newAttempt = false) => {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }
    
    try {
      // Create endpoint with query parameters
      const url = `${EndPOINTS.questionFetch(examId).url}?page=${page}&limit=${limit}${newAttempt ? '&newAttempt=true' : ''}`;
      const endpoint = {
        url,
        method: EndPOINTS.questionFetch(examId).method
      };
      
      const response = await apiRequest(endpoint, null, {
        headers: {
          Authorization: sessionId
        }
      });
      
      return { data: response };
    } catch (error) {
      console.error('Error fetching exam questions:', error);
      throw error;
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
      
      // Construct the endpoint - use attend endpoint for getting questions
      console.log('📚 [FIXED] Using /attend endpoint for fetching questions (not /new-attempt)');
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
  getMyExams: async (params = {}) => {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }
    
    try {
      // Construct URL with query parameters if any are provided
      let url = EndPOINTS.myExams.url;
      if (params && Object.keys(params).length > 0) {
        const searchParams = new URLSearchParams();
        Object.keys(params).forEach(key => {
          if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
            searchParams.append(key, params[key]);
          }
        });
        if (searchParams.toString()) {
          url += '?' + searchParams.toString();
        }
      }
      
      console.log('Fetching my exams with URL:', url);
      
      try {
        const response = await apiRequest(
          {
            url: url,
            method: EndPOINTS.myExams.method
          },
          null,
          {
            headers: {
              Authorization: sessionId,
              'Content-Type': 'application/json'
            }
          }
        );
        
        console.log('Got my exams response:', response);
        
        // If the API returns data directly or wrapped in a data object
        if (response.data) {
          return { data: response.data };
        } else {
          return { data: response };
        }
      } catch (apiError) {
        console.error('API error in getMyExams:', apiError);
        throw apiError;
      }
    } catch (error) {
      console.error('Error fetching user exams:', error);
      throw error;
    }
  },
  
  // Get detailed exam history with filtering options
  getMyExamHistory: async (params = {}) => {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }
    
    try {
      // Construct URL with query parameters if any are provided
      let url = EndPOINTS.myExamHistory.url;
      if (params && Object.keys(params).length > 0) {
        const searchParams = new URLSearchParams();
        Object.keys(params).forEach(key => {
          if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
            searchParams.append(key, params[key]);
          }
        });
        if (searchParams.toString()) {
          url += '?' + searchParams.toString();
        }
      }
      
      // Force request to be fresh with a timestamp
      const timestamp = new Date().getTime();
      url += (url.includes('?') ? '&' : '?') + `t=${timestamp}`;
      
      console.log('Fetching exam history with URL:', url);
      
      try {
        const response = await apiRequest(
          {
            url: url,
            method: EndPOINTS.myExamHistory.method
          },
          null,
          {
            headers: {
              Authorization: sessionId,
              'Cache-Control': 'no-cache, no-store',
              'Content-Type': 'application/json'
            }
          }
        );
        
        console.log('Got exam history response:', response);
        
        // If the API returns data directly or wrapped in a data object
        if (response.data) {
          return { data: response.data };
        } else {
          return { data: response };
        }
      } catch (apiError) {
        console.error('API error in getMyExamHistory:', apiError);
        throw apiError;
      }
    } catch (error) {
      console.error('Error fetching exam history:', error);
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
        EndPOINTS.securityEvent(examId),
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
  },

  // Get exam status for a specific exam
  getExamStatus: async (examId) => {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }
    
    try {
      const response = await apiRequest(EndPOINTS.examAttendence(examId), null, {
        headers: {
          Authorization: sessionId
        }
      });
      
      return { data: response };
    } catch (error) {
      console.error('Error fetching exam status:', error);
      throw error;
    }
  },
  
  // Start attending an exam
  startExam: async (examId, newAttempt = false) => {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }
    
    try {
      // Use the appropriate endpoint based on whether this is a new attempt
      const endpoint = newAttempt 
        ? EndPOINTS.examNewAttempt(examId)
        : EndPOINTS.examAttend(examId);
      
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
      console.error('Error starting exam:', error);
      throw error;
    }
  },
  
  // Submit an answer during an exam
  submitAnswer: async (examId, answerData) => {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }
    
    try {
      const response = await apiRequest(EndPOINTS.answerSubmit(examId), answerData, {
        headers: {
          Authorization: sessionId,
          'Content-Type': 'application/json'
        }
      });
      
      return { data: response };
    } catch (error) {
      console.error('Error submitting answer:', error);
      throw error;
    }
  },
  
  // Complete an exam
  completeExam: async (examId) => {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }
    
    try {
      const response = await apiRequest(EndPOINTS.completeExam(examId), null, {
        headers: {
          Authorization: sessionId
        }
      });
      
      return { data: response };
    } catch (error) {
      console.error('Error completing exam:', error);
      throw error;
    }
  },
  
  // Get exam results
  getExamResult: async (examId) => {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }
    
    try {
      const response = await apiRequest(EndPOINTS.examResult(examId), null, {
        headers: {
          Authorization: sessionId
        }
      });
      
      return { data: response };
    } catch (error) {
      console.error('Error fetching exam result:', error);
      throw error;
    }
  },
  
  // Report security events during an exam
  reportSecurityEvent: async (examId, eventData) => {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }
    
    try {
      const response = await apiRequest(EndPOINTS.securityEvent(examId), eventData, {
        headers: {
          Authorization: sessionId,
          'Content-Type': 'application/json'
        }
      });
      
      return { data: response };
    } catch (error) {
      console.error('Error reporting security event:', error);
      throw error;
    }
  },
  
  // Check if a user is eligible to take an exam
  checkExamEligibility: async (examId) => {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }
    
    try {
      const response = await apiRequest(EndPOINTS.checkExamEligibility(examId), null, {
        headers: {
          Authorization: sessionId
        }
      });
      
      return { data: response };
    } catch (error) {
      console.error('Error checking exam eligibility:', error);
      throw error;
    }
  },

  /**
   * Get all attempts for an exam
   * @param {string} examId - The exam ID
   * @returns {Promise} Promise object with attempts data
   */
  getExamAttempts: async (examId) => {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }
    
    try {
      const response = await apiRequest(EndPOINTS.examAttempts(examId), null, {
        headers: {
          Authorization: sessionId
        }
      });
      
      return { data: response };
    } catch (error) {
      console.error('Error fetching exam attempts:', error);
      throw error;
    }
  }
};

export default examAttendanceApi;
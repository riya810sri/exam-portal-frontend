import axios from 'axios';
import { EndPOINTS } from '../config/endpoints';
import { apiRequest } from '../config/api';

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
  // Fetch questions for exam attendance with pagination
  fetchExamQuestions: async (examId, page = 1, limit = 1, newAttempt = false) => {
    try {
      const response = await axios.get(`/api/exam-attendance/${examId}/attend`, {
        params: { page, limit, newAttempt }
      });
      return response.data;
    } catch (error) {
      // Use the helper function to handle max attempts errors consistently
      return handleMaxAttemptsError(error);
    }
  },

  // Submit answer for a question
  submitAnswer: async (examId, questionId, selectedAnswer) => {
    try {
      const response = await axios.post(`/api/exam-attendance/${examId}/submit-answer`, {
        questionId,
        selectedAnswer
      });
      return response.data;
    } catch (error) {
      console.error('Error submitting answer:', error);
      return handleMaxAttemptsError(error);
    }
  },

  // Check exam status (in progress, completed, etc.)
  checkExamStatus: async (examId) => {
    try {
      const response = await axios.get(`/api/exam-attendance/${examId}/status`);
      return response.data;
    } catch (error) {
      console.error('Error checking exam status:', error);
      return handleMaxAttemptsError(error);
    }
  },

  // Complete the exam
  completeExam: async (examId) => {
    try {
      const response = await axios.post(`/api/exam-attendance/${examId}/complete`);
      return response.data;
    } catch (error) {
      console.error('Error completing exam:', error);
      return handleMaxAttemptsError(error);
    }
  },

  // Get exam results
  getExamResults: async (examId) => {
    try {
      const response = await axios.get(`/api/exam-attendance/${examId}/complete`);
      return response.data;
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
      // Use the apiRequest function which automatically handles authentication
      const data = await apiRequest({
        ...EndPOINTS.myExamHistory,
        params
      });
      console.log('Received detailed exam history:', data);
      return data;
    } catch (error) {
      console.error('Error fetching detailed exam history:', error);
      throw error;
    }
  }
};

export default examAttendanceApi;
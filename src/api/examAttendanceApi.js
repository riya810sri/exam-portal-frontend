import axios from 'axios';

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
  }
};

export default examAttendanceApi;
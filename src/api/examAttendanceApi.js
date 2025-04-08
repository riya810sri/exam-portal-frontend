import axios from 'axios';

// API service for exam attendance
const examAttendanceApi = {
  // Fetch questions for exam attendance with pagination
  fetchExamQuestions: async (examId, page = 1, limit = 1) => {
    try {
      const response = await axios.get(`/api/exam-attendance/${examId}/attend`, {
        params: { page, limit }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching exam questions:', error);
      throw error;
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
      throw error;
    }
  },

  // Check exam status (in progress, completed, etc.)
  checkExamStatus: async (examId) => {
    try {
      const response = await axios.get(`/api/exam-attendance/${examId}/status`);
      return response.data;
    } catch (error) {
      console.error('Error checking exam status:', error);
      throw error;
    }
  },

  // Complete the exam
  completeExam: async (examId) => {
    try {
      const response = await axios.post(`/api/exam-attendance/${examId}/complete`);
      return response.data;
    } catch (error) {
      console.error('Error completing exam:', error);
      throw error;
    }
  },

  // Get exam results
  getExamResults: async (examId) => {
    try {
      const response = await axios.get(`/api/exam-attendance/${examId}/complete`);
      return response.data;
    } catch (error) {
      console.error('Error fetching exam results:', error);
      throw error;
    }
  }
};

export default examAttendanceApi; 
// filepath: /home/rocket-bhaiya/Documents/techonquer/exam-portal-frontend/src/api/examapi.js
import axios from 'axios';
import { EndPOINTS } from '../config/endpoints';

// API service for exam-related operations
const examApi = {
  // Get all exams
  getAllExams: async () => {
    try {
      const response = await axios.get('/api/exams');
      return response.data;
    } catch (error) {
      console.error('Error fetching exams:', error);
      throw error;
    }
  },

  // Get exam by ID
  getExamById: async (examId) => {
    try {
      const response = await axios.get(`/api/exams/${examId}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching exam ${examId}:`, error);
      throw error;
    }
  },

  // Get available exams
  getAvailableExams: async () => {
    try {
      const response = await axios.get('/api/exams/available');
      return response.data;
    } catch (error) {
      console.error('Error fetching available exams:', error);
      throw error;
    }
  },

  // Create a new exam
  createExam: async (examData) => {
    try {
      const response = await axios.post('/api/exams', examData);
      return response.data;
    } catch (error) {
      console.error('Error creating exam:', error);
      throw error;
    }
  },

  // Update an existing exam
  updateExam: async (examId, examData) => {
    try {
      const response = await axios.put(`/api/exams/${examId}`, examData);
      return response.data;
    } catch (error) {
      console.error(`Error updating exam ${examId}:`, error);
      throw error;
    }
  },

  // Delete an exam
  deleteExam: async (examId) => {
    try {
      const response = await axios.delete(`/api/exams/${examId}`);
      return response.data;
    } catch (error) {
      console.error(`Error deleting exam ${examId}:`, error);
      throw error;
    }
  },

  // Add question to an exam
  addQuestion: async (examId, questionData) => {
    try {
      const response = await axios.post(`/api/exams/${examId}/questions`, questionData);
      return response.data;
    } catch (error) {
      console.error(`Error adding question to exam ${examId}:`, error);
      throw error;
    }
  },

  // Get questions for an exam
  getExamQuestions: async (examId) => {
    try {
      const response = await axios.get(`/api/exams/${examId}/questions`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching questions for exam ${examId}:`, error);
      throw error;
    }
  },

  // Get user exam attempts
  getUserExamAttempts: async (examId) => {
    try {
      const response = await axios.get(`/api/exams/${examId}/attempts`);
      return response.data;
    } catch (error) {
      // If there's an error response with data about maximum attempts, return it
      if (error.response && error.response.data && error.response.data.message && 
          error.response.data.message.includes("Maximum attempts reached")) {
        return {
          error: true,
          ...error.response.data
        };
      }
      console.error(`Error fetching attempts for exam ${examId}:`, error);
      throw error;
    }
  },

  // Get exam result by ID
  getExamResult: async (examId) => {
    try {
      const response = await axios.get(`/api/exams/${examId}/result`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching result for exam ${examId}:`, error);
      throw error;
    }
  },

  // Get all exams created by the current user
  getUserExams: async () => {
    try {
      const response = await axios.get('/api/exams/my-exams');
      return response.data;
    } catch (error) {
      console.error('Error fetching user exams:', error);
      throw error;
    }
  },

  // Get pending exams for approval (admin only)
  getPendingExams: async () => {
    try {
      const response = await axios.get('/api/exams/pending');
      return response.data;
    } catch (error) {
      console.error('Error fetching pending exams:', error);
      throw error;
    }
  },

  // Get approved exams (admin only)
  getApprovedExams: async () => {
    try {
      const response = await axios.get('/api/exams/approved');
      return response.data;
    } catch (error) {
      console.error('Error fetching approved exams:', error);
      throw error;
    }
  },

  // Approve an exam (admin only)
  approveExam: async (examId) => {
    try {
      const response = await axios.put(`/api/exams/${examId}/approve`);
      return response.data;
    } catch (error) {
      console.error(`Error approving exam ${examId}:`, error);
      throw error;
    }
  },

  // Reject an exam (admin only)
  rejectExam: async (examId, reason) => {
    try {
      const response = await axios.put(`/api/exams/${examId}/reject`, { reason });
      return response.data;
    } catch (error) {
      console.error(`Error rejecting exam ${examId}:`, error);
      throw error;
    }
  }
};

export default examApi;
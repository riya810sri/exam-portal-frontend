import { apiRequest } from '../config/api';
import { EndPOINTS } from '../config/endpoints';

/**
 * API module for exam-related operations
 */
const examApi = {
  /**
   * Get all available exams for the current user
   * @returns {Promise} Promise object with exam data
   */
  getAvailableExams: async () => {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }
    
    try {
      // Create an array to store all exams
      let allExams = [];
      
      // Fetch regular exams first
      const response = await apiRequest(EndPOINTS.examFetch, null, {
        headers: {
          Authorization: sessionId
        }
      });
      
      if (Array.isArray(response)) {
        allExams = response;
      } else if (response && response.exams && Array.isArray(response.exams)) {
        allExams = response.exams;
      }
      
      // Also fetch approved exams
      try {
        const approvedResponse = await apiRequest(EndPOINTS.approvedExams, null, {
          headers: {
            Authorization: sessionId
          }
        });
        
        let approvedExams = [];
        
        if (Array.isArray(approvedResponse)) {
          approvedExams = approvedResponse;
        } else if (approvedResponse && approvedResponse.exams && Array.isArray(approvedResponse.exams)) {
          approvedExams = approvedResponse.exams;
        }
        
        // Merge approved exams with regular exams (avoid duplicates)
        if (approvedExams.length > 0) {
          const existingIds = new Set(allExams.map(exam => exam._id));
          const newApprovedExams = approvedExams.filter(exam => !existingIds.has(exam._id));
          
          if (newApprovedExams.length > 0) {
            allExams = [...allExams, ...newApprovedExams];
          }
        }
      } catch (error) {
        console.error('Error fetching approved exams:', error);
      }
      
      return { data: { exams: allExams } };
    } catch (error) {
      console.error('Error in exam fetching process:', error);
      throw error;
    }
  },
  
  /**
   * Get a specific exam by ID
   * @param {string} examId - The exam ID
   * @returns {Promise} Promise object with exam data
   */
  getExamById: async (examId) => {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }
    
    try {
      const response = await apiRequest(EndPOINTS.examDetails(examId), null, {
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
   * Create a new exam
   * @param {Object} examData - The exam data to create
   * @returns {Promise} Promise object with created exam data
   */
  createExam: async (examData) => {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }
    
    try {
      const response = await apiRequest(EndPOINTS.CREATEEXAM, examData, {
        headers: {
          Authorization: sessionId,
          'Content-Type': 'application/json'
        }
      });
      
      return { data: response };
    } catch (error) {
      console.error('Error creating exam:', error);
      throw error;
    }
  },
  
  /**
   * Update an existing exam
   * @param {string} examId - The exam ID to update
   * @param {Object} examData - The updated exam data
   * @returns {Promise} Promise object with updated exam data
   */
  updateExam: async (examId, examData) => {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }
    
    try {
      const response = await apiRequest(EndPOINTS.updateExam(examId), examData, {
        headers: {
          Authorization: sessionId,
          'Content-Type': 'application/json'
        }
      });
      
      return { data: response };
    } catch (error) {
      console.error('Error updating exam:', error);
      throw error;
    }
  },
  
  /**
   * Delete an exam by ID
   * @param {string} examId - The exam ID to delete
   * @returns {Promise} Promise object with deletion result
   */
  deleteExam: async (examId) => {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }
    
    try {
      const response = await apiRequest(EndPOINTS.deleteExam(examId), null, {
        headers: {
          Authorization: sessionId
        }
      });
      
      return { data: response };
    } catch (error) {
      console.error('Error deleting exam:', error);
      throw error;
    }
  },
  
  /**
   * Publish an exam by ID
   * @param {string} examId - The exam ID to publish
   * @returns {Promise} Promise object with publish result
   */
  publishExam: async (examId) => {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }
    
    try {
      const response = await apiRequest(EndPOINTS.examPublish(examId), null, {
        headers: {
          Authorization: sessionId,
          'Content-Type': 'application/json'
        }
      });
      
      return { data: response };
    } catch (error) {
      console.error('Error publishing exam:', error);
      throw error;
    }
  },
  
  /**
   * Unpublish an exam by ID
   * @param {string} examId - The exam ID to unpublish
   * @returns {Promise} Promise object with unpublish result
   */
  unpublishExam: async (examId) => {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }
    
    try {
      const response = await apiRequest(EndPOINTS.examUnpublish(examId), null, {
        headers: {
          Authorization: sessionId,
          'Content-Type': 'application/json'
        }
      });
      
      return { data: response };
    } catch (error) {
      console.error('Error unpublishing exam:', error);
      throw error;
    }
  },
  
  /**
   * Approve an exam by ID
   * @param {string} examId - The exam ID to approve
   * @returns {Promise} Promise object with approval result
   */
  approveExam: async (examId) => {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }
    
    try {
      const response = await apiRequest(EndPOINTS.examApprove(examId), null, {
        headers: {
          Authorization: sessionId,
          'Content-Type': 'application/json'
        }
      });
      
      return { data: response };
    } catch (error) {
      console.error('Error approving exam:', error);
      throw error;
    }
  }
};

export default examApi; 
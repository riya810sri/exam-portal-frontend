import { EndPOINTS } from '../config/endpoints';
import { apiRequest } from '../config/api';

/**
 * Enhanced Exam API with Smart Session Management
 * Handles session conflicts, provides user choice interface integration,
 * and implements robust conflict detection as per FRONTEND_NEW_ATTEMPT_INTEGRATION.md
 */
export class EnhancedExamApi {
  
  /**
   * Smart attempt initialization with conflict detection
   * Returns different response types based on backend status
   */
  static async smartAttemptStart(examId) {
    console.log('🧠 [ENHANCED] Smart attempt start for exam:', examId);
    
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }

    try {
      // Try to start new attempt - backend will return 409 if conflict exists
      console.log('📡 [ENHANCED] Attempting new-attempt endpoint...');
      
      const response = await apiRequest(
        EndPOINTS.examNewAttempt(examId),
        null,
        {
          headers: {
            'Authorization': sessionId,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('✅ [ENHANCED] New attempt started successfully:', response);
      return {
        success: true,
        type: 'NEW_ATTEMPT_STARTED',
        data: response
      };

    } catch (error) {
      console.log('🔍 [ENHANCED] Analyzing response for conflict detection...');
      
      // Check for session conflict (409 status)
      if (error.response?.status === 409) {
        console.log('⚠️ [ENHANCED] Session conflict detected (409 response)');
        
        const conflictData = error.response.data;
        console.log('📊 [ENHANCED] Conflict data received:', conflictData);
        
        return {
          success: false,
          type: 'SESSION_CONFLICT',
          conflict: true,
          conflictData: {
            message: conflictData.message || 'Session conflict detected',
            existingAttempt: conflictData.existingAttempt || {},
            sessionDetails: conflictData.sessionDetails || {},
            // Enhanced conflict information
            attemptId: conflictData.existingAttempt?.id,
            status: conflictData.existingAttempt?.status,
            startTime: conflictData.existingAttempt?.startTime,
            currentQuestion: conflictData.existingAttempt?.currentQuestion,
            totalQuestions: conflictData.existingAttempt?.totalQuestions,
            answeredQuestions: conflictData.existingAttempt?.answeredQuestions,
            duration: conflictData.existingAttempt?.duration,
            timeRemaining: conflictData.existingAttempt?.timeRemaining
          }
        };
      }

      // Check for maximum attempts reached
      if (error.response?.status === 403 && 
          error.response?.data?.message?.includes('Maximum attempts')) {
        console.log('🚫 [ENHANCED] Maximum attempts reached');
        
        return {
          success: false,
          type: 'MAX_ATTEMPTS_REACHED',
          error: error.response.data
        };
      }

      // Check for exam not found or other client errors
      if (error.response?.status === 404) {
        console.log('❌ [ENHANCED] Exam not found');
        
        return {
          success: false,
          type: 'EXAM_NOT_FOUND',
          error: error.response.data
        };
      }

      // Check for authentication errors
      if (error.response?.status === 401) {
        console.log('🔐 [ENHANCED] Authentication error');
        
        return {
          success: false,
          type: 'AUTH_ERROR',
          error: error.response.data
        };
      }

      // Other server errors
      console.error('💥 [ENHANCED] Unexpected error during attempt start:', error);
      
      return {
        success: false,
        type: 'SERVER_ERROR',
        error: error.response?.data || { message: error.message }
      };
    }
  }

  /**
   * Force start new attempt (user chose to discard existing session)
   */
  static async forceNewAttempt(examId) {
    console.log('💪 [ENHANCED] Force starting new attempt for exam:', examId);
    
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }

    try {
      const response = await apiRequest(
        EndPOINTS.examForceNewAttempt(examId),
        {},
        {
          headers: {
            'Authorization': sessionId,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('✅ [ENHANCED] Force new attempt successful:', response);
      return {
        success: true,
        type: 'FORCE_NEW_ATTEMPT_STARTED',
        data: response
      };

    } catch (error) {
      console.error('💥 [ENHANCED] Error forcing new attempt:', error);
      
      return {
        success: false,
        type: 'FORCE_ATTEMPT_ERROR',
        error: error.response?.data || { message: error.message }
      };
    }
  }

  /**
   * Continue existing session (user chose to resume)
   */
  static async continueExistingSession(examId) {
    console.log('🔄 [ENHANCED] Continuing existing session for exam:', examId);
    
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }

    try {
      // Use the attend endpoint to continue existing session
      const response = await apiRequest(
        EndPOINTS.examAttend(examId, 1, 1),
        null,
        {
          headers: {
            'Authorization': sessionId,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('✅ [ENHANCED] Continue session successful:', response);
      return {
        success: true,
        type: 'EXISTING_SESSION_CONTINUED',
        data: response
      };

    } catch (error) {
      console.error('💥 [ENHANCED] Error continuing session:', error);
      
      return {
        success: false,
        type: 'CONTINUE_SESSION_ERROR',
        error: error.response?.data || { message: error.message }
      };
    }
  }

  /**
   * Get exam questions with smart session handling
   */
  static async getExamQuestions(examId, page = 1, limit = 1, forceNew = false) {
    console.log(`📚 [ENHANCED] Getting exam questions (page ${page}, forceNew: ${forceNew})`);
    
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }

    try {
      const endpoint = forceNew 
        ? EndPOINTS.examNewAttempt(examId)
        : EndPOINTS.examAttend(examId, page, limit);

      const response = await apiRequest(
        endpoint,
        null,
        {
          headers: {
            'Authorization': sessionId,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('✅ [ENHANCED] Questions fetched successfully');
      return {
        success: true,
        type: 'QUESTIONS_FETCHED',
        data: response
      };

    } catch (error) {
      console.error('💥 [ENHANCED] Error fetching questions:', error);
      
      return {
        success: false,
        type: 'FETCH_QUESTIONS_ERROR',
        error: error.response?.data || { message: error.message }
      };
    }
  }

  /**
   * Check exam eligibility and session status
   */
  static async checkExamStatus(examId) {
    console.log('🔍 [ENHANCED] Checking exam status for:', examId);
    
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
      throw new Error('Authentication required');
    }

    try {
      // Check eligibility first
      const eligibilityResponse = await apiRequest(
        EndPOINTS.checkExamEligibility(examId),
        null,
        {
          headers: {
            'Authorization': sessionId
          }
        }
      );

      // Check attendance status
      const attendanceResponse = await apiRequest(
        EndPOINTS.examAttendence(examId),
        null,
        {
          headers: {
            'Authorization': sessionId
          }
        }
      );

      console.log('✅ [ENHANCED] Exam status check complete');
      return {
        success: true,
        type: 'STATUS_CHECK_COMPLETE',
        data: {
          eligibility: eligibilityResponse,
          attendance: attendanceResponse
        }
      };

    } catch (error) {
      console.error('💥 [ENHANCED] Error checking exam status:', error);
      
      return {
        success: false,
        type: 'STATUS_CHECK_ERROR',
        error: error.response?.data || { message: error.message }
      };
    }
  }

  /**
   * Enhanced error handler that provides user-friendly messages
   */
  static handleApiError(error, context = 'exam operation') {
    console.error(`🚨 [ENHANCED] Error in ${context}:`, error);
    
    if (!error.response) {
      return {
        type: 'NETWORK_ERROR',
        message: 'Network error. Please check your connection and try again.',
        userMessage: 'Connection problem. Please check your internet and try again.'
      };
    }

    const status = error.response.status;
    const data = error.response.data;

    switch (status) {
      case 401:
        return {
          type: 'AUTH_ERROR',
          message: 'Authentication failed',
          userMessage: 'Your session has expired. Please log in again.'
        };
      
      case 403:
        return {
          type: 'PERMISSION_ERROR',
          message: data?.message || 'Access denied',
          userMessage: data?.message || 'You do not have permission to access this exam.'
        };
      
      case 404:
        return {
          type: 'NOT_FOUND',
          message: 'Exam not found',
          userMessage: 'The exam you\'re looking for could not be found.'
        };
      
      case 409:
        return {
          type: 'CONFLICT',
          message: data?.message || 'Conflict detected',
          userMessage: 'There is an existing session for this exam.',
          conflictData: data
        };
      
      case 429:
        return {
          type: 'RATE_LIMIT',
          message: 'Too many requests',
          userMessage: 'Too many attempts. Please wait a moment before trying again.'
        };
      
      case 500:
        return {
          type: 'SERVER_ERROR',
          message: 'Internal server error',
          userMessage: 'Something went wrong on our end. Please try again later.'
        };
      
      default:
        return {
          type: 'UNKNOWN_ERROR',
          message: data?.message || 'Unknown error occurred',
          userMessage: 'An unexpected error occurred. Please try again.'
        };
    }
  }
}

export default EnhancedExamApi;

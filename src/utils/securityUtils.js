import examAttendanceApi from '../api/examAttendanceApi';
import testSocketManager from '../config/testSocketConfig';

/**
 * Utility functions for security features
 */
const securityUtils = {
  /**
   * Report a security event during an exam
   * @param {string} examId - The exam ID
   * @param {string} eventType - Type of security event (e.g., 'FULLSCREEN_EXIT', 'TAB_SWITCH')
   * @param {Object} details - Additional details about the event
   * @returns {Promise} Promise resolving to the report result
   */
  reportSecurityEvent: async (examId, eventType, details = {}) => {
    if (!examId) {
      console.error('Cannot report security event: examId is required');
      return { success: false, error: 'Missing examId' };
    }
    
    try {
      const eventData = {
        evidenceType: eventType,
        details: {
          timestamp: new Date().toISOString(),
          ...details
        },
        source: 'CLIENT'
      };
      
      // 🔌 [TEST-SOCKET] Send to test server via socket
      testSocketManager.sendEvent({
        type: 'SECURITY_EVENT',
        examId,
        eventType,
        ...eventData,
        timestamp: new Date().toISOString()
      });
      
      const result = await examAttendanceApi.reportSecurityEvent(examId, eventData);
      return { success: true, data: result.data };
    } catch (error) {
      console.error('Error reporting security event:', error);
      return { success: false, error };
    }
  },
  
  /**
   * Track fullscreen exit events
   * @param {string} examId - The exam ID
   * @param {number} warningCount - Number of previous warnings
   * @returns {Promise} Promise resolving to the report result
   */
  reportFullscreenExit: async (examId, warningCount) => {
    return securityUtils.reportSecurityEvent(examId, 'FULLSCREEN_EXIT', { warningCount });
  },
  
  /**
   * Check if an exam requires auto-submission after security violations
   * @param {number} warningCount - Current warning count
   * @param {number} maxWarnings - Maximum allowed warnings before auto-submission (default: 3)
   * @returns {boolean} Whether the exam should be auto-submitted
   */
  shouldAutoSubmit: (warningCount, maxWarnings = 3) => {
    return warningCount >= maxWarnings;
  }
};

export default securityUtils; 
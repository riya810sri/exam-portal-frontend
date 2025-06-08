// Test API for security events - sends all security events to test server
import { apiRequest } from './api';
import { TEST_ENDPOINTS } from '../config/testEndpoints';

/**
 * Test API for security events monitoring
 * Redirects all security events to localhost:50505 for testing
 */
const testSecurityApi = {
  
  /**
   * Send security event to test server
   * @param {string} examId - The exam ID
   * @param {string} eventType - Type of security event
   * @param {Object} eventData - Additional event data
   * @returns {Promise} Promise resolving to the response
   */
  sendSecurityEvent: async (examId, eventType, eventData) => {
    try {
      console.log(`[TEST] Sending security event: ${eventType} for exam ${examId} to test server`);
      
      const payload = {
        examId,
        eventType,
        eventData: {
          ...eventData,
          timestamp: new Date().toISOString(),
          source: 'FRONTEND_TEST',
          userAgent: navigator.userAgent,
          url: window.location.href
        }
      };
      
      console.log('[TEST] Security event payload:', payload);
      
      const response = await apiRequest(
        TEST_ENDPOINTS.securityEvent(examId),
        payload,
        {
          headers: {
            'Content-Type': 'application/json',
            'X-Test-Mode': 'true'
          }
        }
      );
      
      console.log('[TEST] Security event sent successfully:', response);
      return response;
    } catch (error) {
      console.error('[TEST] Error sending security event:', error);
      
      // Fallback to generic test endpoint if exam-specific fails
      try {
        console.log('[TEST] Attempting fallback to generic test endpoint...');
        
        const fallbackPayload = {
          examId,
          eventType,
          eventData,
          timestamp: new Date().toISOString(),
          source: 'FRONTEND_TEST_FALLBACK',
          error: error.message
        };
        
        const fallbackResponse = await apiRequest(
          TEST_ENDPOINTS.testSecurityEvent,
          fallbackPayload,
          {
            headers: {
              'Content-Type': 'application/json',
              'X-Test-Mode': 'true'
            }
          }
        );
        
        console.log('[TEST] Fallback security event sent:', fallbackResponse);
        return fallbackResponse;
      } catch (fallbackError) {
        console.error('[TEST] Fallback also failed:', fallbackError);
        return { status: 'error', message: 'Failed to send security event to test server' };
      }
    }
  },

  /**
   * Send batch security events for testing
   * @param {Array} events - Array of security events
   * @returns {Promise} Promise resolving to the response
   */
  sendBatchSecurityEvents: async (events) => {
    try {
      console.log(`[TEST] Sending batch of ${events.length} security events to test server`);
      
      const payload = {
        events,
        batchTimestamp: new Date().toISOString(),
        source: 'FRONTEND_BATCH_TEST'
      };
      
      const response = await apiRequest(
        TEST_ENDPOINTS.batchSecurityEvents,
        payload,
        {
          headers: {
            'Content-Type': 'application/json',
            'X-Test-Mode': 'true'
          }
        }
      );
      
      console.log('[TEST] Batch security events sent successfully:', response);
      return response;
    } catch (error) {
      console.error('[TEST] Error sending batch security events:', error);
      return { status: 'error', message: 'Failed to send batch security events' };
    }
  },

  /**
   * Test connectivity to the test server
   * @returns {Promise} Promise resolving to connectivity status
   */
  testConnection: async () => {
    try {
      console.log('[TEST] Testing connection to security test server...');
      
      const response = await fetch(`${TEST_ENDPOINTS.testSecurityEvent.url}/ping`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-Test-Mode': 'true'
        }
      });
      
      if (response.ok) {
        console.log('[TEST] Test server connection successful');
        return { status: 'success', message: 'Test server is reachable' };
      } else {
        console.warn('[TEST] Test server responded with error:', response.status);
        return { status: 'warning', message: `Test server responded with ${response.status}` };
      }
    } catch (error) {
      console.error('[TEST] Test server connection failed:', error);
      return { status: 'error', message: 'Cannot reach test server' };
    }
  }
};

export default testSecurityApi;

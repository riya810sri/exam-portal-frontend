// Test Socket Configuration for Security Events
// This sends security events to localhost:50505 test server via socket

class TestSocketManager {
  constructor() {
    this.socket = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 2000;
    this.isTestMode = false;
  }

  // Initialize socket connection to test server
  connect() {
    try {
      console.log('🔌 [TEST-SOCKET] Connecting to test server at localhost:50505');
      
      // Create WebSocket connection to test server
      this.socket = new WebSocket('ws://localhost:50505');
      
      this.socket.onopen = () => {
        console.log('✅ [TEST-SOCKET] Connected to test server');
        this.reconnectAttempts = 0;
        this.isTestMode = true;
        
        // Send initial connection event
        this.sendEvent({
          type: 'CONNECTION',
          message: 'Test socket connected',
          timestamp: new Date().toISOString(),
          source: 'exam-portal-frontend'
        });
      };
      
      this.socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('📨 [TEST-SOCKET] Received from server:', data);
        } catch (error) {
          console.log('📨 [TEST-SOCKET] Received raw message:', event.data);
        }
      };
      
      this.socket.onclose = (event) => {
        console.log('🔌 [TEST-SOCKET] Connection closed:', event.code, event.reason);
        this.isTestMode = false;
        this.handleReconnect();
      };
      
      this.socket.onerror = (error) => {
        console.error('❌ [TEST-SOCKET] Connection error:', error);
        this.isTestMode = false;
      };
      
    } catch (error) {
      console.error('❌ [TEST-SOCKET] Failed to create socket connection:', error);
    }
  }

  // Handle reconnection logic
  handleReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`🔄 [TEST-SOCKET] Reconnecting attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
      
      setTimeout(() => {
        this.connect();
      }, this.reconnectDelay * this.reconnectAttempts);
    } else {
      console.error('❌ [TEST-SOCKET] Max reconnection attempts reached');
    }
  }

  // Send security event to test server
  sendEvent(eventData) {
    if (!this.isTestMode || !this.socket || this.socket.readyState !== WebSocket.OPEN) {
      console.warn('⚠️ [TEST-SOCKET] Socket not connected, event not sent:', eventData.type);
      return false;
    }

    try {
      const payload = {
        ...eventData,
        timestamp: new Date().toISOString(),
        source: 'exam-portal-frontend',
        sessionId: localStorage.getItem('sessionId') || 'unknown',
        userId: this.getUserId(),
        examId: this.getCurrentExamId()
      };

      this.socket.send(JSON.stringify(payload));
      console.log('📤 [TEST-SOCKET] Security event sent:', payload.type, payload);
      return true;
    } catch (error) {
      console.error('❌ [TEST-SOCKET] Failed to send event:', error);
      return false;
    }
  }

  // Helper to get user ID
  getUserId() {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      return user.id || user._id || 'unknown';
    } catch {
      return 'unknown';
    }
  }

  // Helper to get current exam ID
  getCurrentExamId() {
    try {
      // Try to get from URL
      const urlParts = window.location.pathname.split('/');
      const examIndex = urlParts.indexOf('exam');
      if (examIndex !== -1 && urlParts[examIndex + 1]) {
        return urlParts[examIndex + 1];
      }
      
      // Try to get from question-list URL
      const questionListIndex = urlParts.indexOf('question-list');
      if (questionListIndex !== -1 && urlParts[questionListIndex + 1]) {
        return urlParts[questionListIndex + 1];
      }
      
      return 'unknown';
    } catch {
      return 'unknown';
    }
  }

  // Disconnect socket
  disconnect() {
    if (this.socket) {
      console.log('🔌 [TEST-SOCKET] Disconnecting from test server');
      this.socket.close();
      this.isTestMode = false;
    }
  }

  // Check if test mode is active
  isConnected() {
    return this.isTestMode && this.socket && this.socket.readyState === WebSocket.OPEN;
  }
}

// Create singleton instance
const testSocketManager = new TestSocketManager();

// Security event types for testing
export const TEST_SECURITY_EVENTS = {
  // Tab/Window Events
  TAB_SWITCH: 'TAB_SWITCH',
  WINDOW_BLUR: 'WINDOW_BLUR',
  WINDOW_FOCUS: 'WINDOW_FOCUS',
  VISIBILITY_CHANGE: 'VISIBILITY_CHANGE',
  
  // Fullscreen Events
  FULLSCREEN_EXIT: 'FULLSCREEN_EXIT',
  FULLSCREEN_ENTER: 'FULLSCREEN_ENTER',
  FULLSCREEN_VIOLATION: 'FULLSCREEN_VIOLATION',
  
  // Copy/Paste Events
  COPY_ATTEMPT: 'COPY_ATTEMPT',
  PASTE_ATTEMPT: 'PASTE_ATTEMPT',
  CUT_ATTEMPT: 'CUT_ATTEMPT',
  SELECT_ALL_ATTEMPT: 'SELECT_ALL_ATTEMPT',
  
  // Keyboard Events
  PRINT_SCREEN_ATTEMPT: 'PRINT_SCREEN_ATTEMPT',
  ALT_TAB_ATTEMPT: 'ALT_TAB_ATTEMPT',
  F12_ATTEMPT: 'F12_ATTEMPT',
  CTRL_SHIFT_I_ATTEMPT: 'CTRL_SHIFT_I_ATTEMPT',
  RIGHT_CLICK_ATTEMPT: 'RIGHT_CLICK_ATTEMPT',
  
  // Mouse Events
  CONTEXT_MENU_ATTEMPT: 'CONTEXT_MENU_ATTEMPT',
  DRAG_START: 'DRAG_START',
  
  // Browser Events
  DEVELOPER_TOOLS_OPEN: 'DEVELOPER_TOOLS_OPEN',
  BROWSER_BACK_ATTEMPT: 'BROWSER_BACK_ATTEMPT',
  BROWSER_FORWARD_ATTEMPT: 'BROWSER_FORWARD_ATTEMPT',
  BROWSER_REFRESH_ATTEMPT: 'BROWSER_REFRESH_ATTEMPT',
  
  // Exam Events
  EXAM_START: 'EXAM_START',
  EXAM_END: 'EXAM_END',
  ANSWER_SUBMIT: 'ANSWER_SUBMIT',
  QUESTION_NAVIGATE: 'QUESTION_NAVIGATE',
  
  // Security Violations
  SECURITY_VIOLATION: 'SECURITY_VIOLATION',
  MAX_VIOLATIONS_REACHED: 'MAX_VIOLATIONS_REACHED',
  EXAM_AUTO_SUBMIT: 'EXAM_AUTO_SUBMIT',
  
  // Connection Events
  CONNECTION: 'CONNECTION',
  DISCONNECTION: 'DISCONNECTION',
  RECONNECTION: 'RECONNECTION'
};

// Main function to send security events to test server
export const sendTestSecurityEvent = (eventType, additionalData = {}) => {
  const eventData = {
    type: eventType,
    message: `Security event: ${eventType}`,
    data: additionalData,
    url: window.location.href,
    userAgent: navigator.userAgent,
    timestamp: new Date().toISOString()
  };

  return testSocketManager.sendEvent(eventData);
};

// Initialize test socket connection
export const initTestSocket = () => {
  console.log('🚀 [TEST-SOCKET] Initializing test socket connection');
  testSocketManager.connect();
  
  // Send initial test event
  setTimeout(() => {
    sendTestSecurityEvent(TEST_SECURITY_EVENTS.CONNECTION, {
      message: 'Test socket initialized for security event monitoring'
    });
  }, 1000);
};

// Disconnect test socket
export const disconnectTestSocket = () => {
  testSocketManager.disconnect();
};

// Check connection status
export const isTestSocketConnected = () => {
  return testSocketManager.isConnected();
};

// Debug function for manual testing from browser console (browser only)
if (typeof window !== 'undefined') {
  window.testSocketDebug = {
    connect: () => {
      console.log('🧪 [DEBUG] Manually connecting test socket...');
      testSocketManager.connect();
    },
    sendTestEvent: () => {
      console.log('🧪 [DEBUG] Sending test event...');
      testSocketManager.sendEvent({
        type: 'TEST_EVENT',
        message: 'Manual test event from browser console',
        timestamp: new Date().toISOString()
      });
    },
    status: () => {
      console.log('🧪 [DEBUG] Test socket status:', {
        isConnected: testSocketManager.isConnected(),
        isTestMode: testSocketManager.isTestMode,
        reconnectAttempts: testSocketManager.reconnectAttempts
      });
    }
  };

  console.log('🧪 [DEBUG] Test socket debug functions available:');
  console.log('- window.testSocketDebug.connect() - Connect to test socket');
  console.log('- window.testSocketDebug.sendTestEvent() - Send test event');
  console.log('- window.testSocketDebug.status() - Check socket status');
}

export default testSocketManager;

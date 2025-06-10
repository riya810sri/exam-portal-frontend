// Test Socket Configuration for Security Events
// This sends security events to localhost:50505 test server via socket

class TestSocketManager {
  constructor() {
    this.socket = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 3; // Reduced from 5 to 3
    this.reconnectDelay = 3000; // Increased from 2000 to 3000
    this.isTestMode = false;
    this.isConnecting = false; // Prevent multiple connection attempts
    this.connectionTimeout = null;
    this.lastConnectionAttempt = 0; // Track last connection attempt
    this.minConnectionDelay = 5000; // Minimum 5 seconds between connection attempts
  }

  // Initialize socket connection to test server
  connect() {
    // Check if enough time has passed since last connection attempt
    const now = Date.now();
    if (now - this.lastConnectionAttempt < this.minConnectionDelay) {
      console.log('⚠️ [TEST-SOCKET] Connection attempt too soon, please wait...');
      return;
    }
    
    // Prevent multiple simultaneous connection attempts
    if (this.isConnecting) {
      console.log('⚠️ [TEST-SOCKET] Connection already in progress, skipping...');
      return;
    }

    // Close existing connection if any
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      console.log('🔌 [TEST-SOCKET] Closing existing connection before reconnecting...');
      this.socket.close();
    }

    this.isConnecting = true;
    this.lastConnectionAttempt = now;

    try {
      console.log('🔌 [TEST-SOCKET] Connecting to test server at localhost:50505');
      
      // Create WebSocket connection to test server with timeout
      this.socket = new WebSocket('ws://localhost:50505');
      
      // Set connection timeout
      this.connectionTimeout = setTimeout(() => {
        if (this.socket && this.socket.readyState === WebSocket.CONNECTING) {
          console.error('❌ [TEST-SOCKET] Connection timeout');
          this.socket.close();
          this.isConnecting = false;
        }
      }, 10000); // 10 second timeout
      
      this.socket.onopen = () => {
        console.log('✅ [TEST-SOCKET] Connected to test server');
        this.reconnectAttempts = 0;
        this.isTestMode = true;
        this.isConnecting = false;
        
        // Clear connection timeout
        if (this.connectionTimeout) {
          clearTimeout(this.connectionTimeout);
          this.connectionTimeout = null;
        }
        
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
        this.isConnecting = false;
        
        // Clear connection timeout
        if (this.connectionTimeout) {
          clearTimeout(this.connectionTimeout);
          this.connectionTimeout = null;
        }
        
        // Only attempt reconnection if it wasn't a manual close and we haven't exceeded attempts
        if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.handleReconnect();
        }
      };
      
      this.socket.onerror = (error) => {
        console.error('❌ [TEST-SOCKET] Connection error:', error);
        this.isTestMode = false;
        this.isConnecting = false;
        
        // Clear connection timeout
        if (this.connectionTimeout) {
          clearTimeout(this.connectionTimeout);
          this.connectionTimeout = null;
        }
      };
      
    } catch (error) {
      console.error('❌ [TEST-SOCKET] Failed to create socket connection:', error);
      this.isConnecting = false;
    }
  }

  // Handle reconnection logic
  handleReconnect() {
    // Don't reconnect if already connecting or if we've reached max attempts
    if (this.isConnecting || this.reconnectAttempts >= this.maxReconnectAttempts) {
      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        console.error('❌ [TEST-SOCKET] Max reconnection attempts reached');
      }
      return;
    }

    this.reconnectAttempts++;
    console.log(`🔄 [TEST-SOCKET] Reconnecting attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
    
    setTimeout(() => {
      this.connect();
    }, this.reconnectDelay * this.reconnectAttempts);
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
      
      // Clear connection timeout
      if (this.connectionTimeout) {
        clearTimeout(this.connectionTimeout);
        this.connectionTimeout = null;
      }
      
      this.socket.close(1000, 'Manual disconnect'); // 1000 = normal closure
      this.isTestMode = false;
      this.isConnecting = false;
    }
  }

  // Check if test mode is active
  isConnected() {
    return this.isTestMode && this.socket && this.socket.readyState === WebSocket.OPEN;
  }

  // Reset connection state (useful for debugging)
  reset() {
    console.log('🔄 [TEST-SOCKET] Resetting connection state...');
    this.disconnect();
    this.reconnectAttempts = 0;
    this.lastConnectionAttempt = 0;
    this.isConnecting = false;
    console.log('✅ [TEST-SOCKET] Connection state reset');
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
  console.log(`🚀 [TEST-SOCKET] Attempting to send event: ${eventType}`);
  
  // Check connection status first
  if (!testSocketManager.isConnected()) {
    console.warn(`⚠️ [TEST-SOCKET] Socket not connected, attempting to connect for event: ${eventType}`);
    
    // Try to connect if not connected
    testSocketManager.connect();
    
    // Return false to indicate event was not sent immediately
    return false;
  }
  
  const eventData = {
    type: eventType,
    message: `Security event: ${eventType}`,
    data: additionalData,
    url: window.location.href,
    userAgent: navigator.userAgent,
    timestamp: new Date().toISOString()
  };

  const success = testSocketManager.sendEvent(eventData);
  
  if (success) {
    console.log(`✅ [TEST-SOCKET] Event sent successfully: ${eventType}`);
  } else {
    console.error(`❌ [TEST-SOCKET] Failed to send event: ${eventType}`);
  }
  
  return success;
};

// Initialize test socket connection
export const initTestSocket = () => {
  console.log('🚀 [TEST-SOCKET] Initializing test socket connection');
  
  // First check if already connected
  if (testSocketManager.isConnected()) {
    console.log('✅ [TEST-SOCKET] Already connected to test server');
    return;
  }
  
  // Connect to test server
  testSocketManager.connect();
  
  // Send initial test event after a delay to ensure connection
  setTimeout(() => {
    if (testSocketManager.isConnected()) {
      sendTestSecurityEvent(TEST_SECURITY_EVENTS.CONNECTION, {
        message: 'Test socket initialized for security event monitoring',
        timestamp: new Date().toISOString()
      });
    } else {
      console.warn('⚠️ [TEST-SOCKET] Connection not established after initialization delay');
    }
  }, 2000); // Wait 2 seconds for connection to establish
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

import securityUtils from './securityUtils';
import testSocketManager from '../config/testSocketConfig';

/**
 * ExamMonitor - A utility to monitor and log security-related activities during exams
 * Tracks keyboard usage, mouse movements, tab visibility, and browser window focus
 */
class ExamMonitor {
  constructor() {
    this.isActive = false;
    this.examId = null;
    this.eventBuffer = [];
    this.bufferLimit = 10; // Number of events to buffer before sending
    this.bufferTimeout = 5000; // Time in ms to wait before sending buffered events
    this.bufferTimer = null;
    this.keyboardEvents = 0;
    this.mouseEvents = 0;
    this.tabSwitches = 0;
    this.windowBlurs = 0;
    
    // Bind event handlers
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleTabVisibilityChange = this.handleTabVisibilityChange.bind(this);
    this.handleWindowBlur = this.handleWindowBlur.bind(this);
    this.handleWindowFocus = this.handleWindowFocus.bind(this);
    
    // Throttle mouse move events
    this.lastMouseMoveTime = 0;
    this.mouseThrottleDelay = 500; // ms between mouse move events
  }

  /**
   * Start monitoring exam activities
   * @param {string} examId - ID of the exam being taken
   */
  startMonitoring(examId) {
    if (this.isActive) {
      console.warn('ExamMonitor is already active');
      return;
    }
    
    this.examId = examId;
    this.isActive = true;
    
    // 🔌 [TEST-SOCKET] Connect to test server
    testSocketManager.connect();
    
    // Attach event listeners
    document.addEventListener('keydown', this.handleKeyDown);
    document.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('visibilitychange', this.handleTabVisibilityChange);
    window.addEventListener('blur', this.handleWindowBlur);
    window.addEventListener('focus', this.handleWindowFocus);
    
    // Start buffer timer
    this.startBufferTimer();
    
    // Log start of monitoring
    this.addToBuffer('MONITORING_STARTED', { message: 'Exam monitoring started' });
    
    // 🔌 [TEST-SOCKET] Send monitoring start event
    testSocketManager.sendEvent({
      type: 'EXAM_MONITORING_STARTED',
      examId,
      timestamp: new Date().toISOString(),
      details: { message: 'Exam monitoring started' }
    });
    
    console.log(`ExamMonitor: Started monitoring for exam ${examId}`);
  }

  /**
   * Stop monitoring exam activities
   */
  stopMonitoring() {
    if (!this.isActive) {
      return;
    }
    
    // Remove event listeners
    document.removeEventListener('keydown', this.handleKeyDown);
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('visibilitychange', this.handleTabVisibilityChange);
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('focus', this.handleWindowFocus);
    
    // Clear buffer timer
    if (this.bufferTimer) {
      clearTimeout(this.bufferTimer);
      this.bufferTimer = null;
    }
    
    // Send any remaining buffered events
    if (this.eventBuffer.length > 0) {
      this.sendBufferedEvents();
    }
    
    // Log summary
    this.sendActivitySummary();
    
    // 🔌 [TEST-SOCKET] Send monitoring stop event
    testSocketManager.sendEvent({
      type: 'EXAM_MONITORING_STOPPED',
      examId: this.examId,
      timestamp: new Date().toISOString(),
      details: { 
        summary: {
          keyboardEvents: this.keyboardEvents,
          mouseEvents: this.mouseEvents,
          tabSwitches: this.tabSwitches,
          windowBlurs: this.windowBlurs
        }
      }
    });
    
    this.isActive = false;
    this.examId = null;
    
    console.log('ExamMonitor: Stopped monitoring');
  }

  /**
   * Handle keyboard events
   * @param {KeyboardEvent} event - The keyboard event
   */
  handleKeyDown(event) {
    if (!this.isActive) return;
    
    // Increment counter
    this.keyboardEvents++;
    
    // Log specific keys of interest (Tab, Alt, Ctrl, PrintScreen)
    const keyOfInterest = ['Tab', 'Alt', 'Control', 'PrintScreen', 'F12'].includes(event.key);
    
    if (keyOfInterest) {
      this.addToBuffer('KEY_PRESS', {
        key: event.key,
        ctrlKey: event.ctrlKey,
        altKey: event.altKey,
        shiftKey: event.shiftKey,
        metaKey: event.metaKey
      });
    }
    
    // Check for common shortcut combinations
    if ((event.ctrlKey && event.key === 'c') || 
        (event.ctrlKey && event.key === 'v') ||
        (event.ctrlKey && event.key === 'p') ||
        (event.altKey && event.key === 'Tab')) {
      
      this.addToBuffer('SHORTCUT_DETECTED', {
        combination: `${event.ctrlKey ? 'Ctrl+' : ''}${event.altKey ? 'Alt+' : ''}${event.shiftKey ? 'Shift+' : ''}${event.key}`,
        description: this.getShortcutDescription(event)
      });
    }
  }

  /**
   * Get description of keyboard shortcut
   * @param {KeyboardEvent} event - The keyboard event
   * @returns {string} Description of the shortcut
   */
  getShortcutDescription(event) {
    if (event.ctrlKey && event.key === 'c') return 'Copy';
    if (event.ctrlKey && event.key === 'v') return 'Paste';
    if (event.ctrlKey && event.key === 'p') return 'Print';
    if (event.altKey && event.key === 'Tab') return 'Window Switch';
    return 'Unknown Shortcut';
  }

  /**
   * Handle mouse movement events (throttled)
   */
  handleMouseMove() {
    if (!this.isActive) return;
    
    const now = Date.now();
    
    // Throttle mouse move events
    if (now - this.lastMouseMoveTime < this.mouseThrottleDelay) {
      return;
    }
    
    this.lastMouseMoveTime = now;
    this.mouseEvents++;
  }

  /**
   * Handle tab visibility changes
   */
  handleTabVisibilityChange() {
    if (!this.isActive) return;
    
    const isHidden = document.hidden;
    this.tabSwitches++;
    
    this.addToBuffer('TAB_VISIBILITY_CHANGE', {
      isHidden,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Handle window blur events (user switching to another window)
   */
  handleWindowBlur() {
    if (!this.isActive) return;
    
    this.windowBlurs++;
    
    this.addToBuffer('WINDOW_BLUR', {
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Handle window focus events (user returning to the exam window)
   */
  handleWindowFocus() {
    if (!this.isActive) return;
    
    this.addToBuffer('WINDOW_FOCUS', {
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Add an event to the buffer
   * @param {string} eventType - Type of event
   * @param {Object} details - Event details
   */
  addToBuffer(eventType, details = {}) {
    if (!this.isActive || !this.examId) return;
    
    const eventData = {
      eventType,
      details,
      timestamp: new Date().toISOString()
    };
    
    this.eventBuffer.push(eventData);
    
    // 🔌 [TEST-SOCKET] Send individual events immediately to test server
    testSocketManager.sendEvent({
      type: 'SECURITY_EVENT',
      examId: this.examId,
      eventType,
      ...eventData,
      source: 'examMonitor'
    });
    
    // Send immediately if buffer is full
    if (this.eventBuffer.length >= this.bufferLimit) {
      this.sendBufferedEvents();
    }
  }

  /**
   * Start the buffer timer to periodically send events
   */
  startBufferTimer() {
    if (this.bufferTimer) {
      clearTimeout(this.bufferTimer);
    }
    
    this.bufferTimer = setTimeout(() => {
      if (this.eventBuffer.length > 0) {
        this.sendBufferedEvents();
      }
      this.startBufferTimer();
    }, this.bufferTimeout);
  }

  /**
   * Send all buffered events to the server
   */
  async sendBufferedEvents() {
    if (!this.isActive || !this.examId || this.eventBuffer.length === 0) return;
    
    try {
      const events = [...this.eventBuffer];
      this.eventBuffer = [];
      
      // Group events by type for more efficient reporting
      const eventsByType = events.reduce((acc, event) => {
        if (!acc[event.eventType]) {
          acc[event.eventType] = [];
        }
        acc[event.eventType].push(event.details);
        return acc;
      }, {});
      
      // Send each event type as a batch
      for (const [eventType, details] of Object.entries(eventsByType)) {
        await securityUtils.reportSecurityEvent(this.examId, eventType, {
          events: details,
          count: details.length,
          batchTimestamp: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error('Failed to send buffered events:', error);
      // Add events back to buffer for retry
      this.eventBuffer = [...this.eventBuffer, ...events];
    }
  }

  /**
   * Send a summary of all activity during the exam
   */
  async sendActivitySummary() {
    if (!this.examId) return;
    
    try {
      await securityUtils.reportSecurityEvent(this.examId, 'ACTIVITY_SUMMARY', {
        keyboardEvents: this.keyboardEvents,
        mouseEvents: this.mouseEvents,
        tabSwitches: this.tabSwitches,
        windowBlurs: this.windowBlurs,
        sessionDuration: this.getSessionDuration(),
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Failed to send activity summary:', error);
    }
  }

  /**
   * Get the duration of the monitoring session
   * @returns {string} Formatted duration string
   */
  getSessionDuration() {
    // Implementation would depend on when monitoring started
    return 'Session duration calculation not implemented';
  }
}

// Create and export a singleton instance
const examMonitor = new ExamMonitor();
export default examMonitor; 
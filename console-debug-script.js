// ===================================================
// EXAM PORTAL SECURITY EVENTS CONSOLE DEBUG SCRIPT
// ===================================================
// Paste this script into the browser console while on the exam portal
// at http://localhost:3001 to test the test socket integration

console.log('🚀 [DEBUG] Loading Security Events Debug Script...');

// Make testSocketManager globally accessible for debugging
if (typeof window.testSocketManager === 'undefined') {
    console.error('❌ [DEBUG] testSocketManager not found! Make sure you are on the exam portal page.');
} else {
    console.log('✅ [DEBUG] testSocketManager found!');
}

// Create debug helper functions
window.testSocketDebug = {
    // Check status
    status: function() {
        console.log('📊 [DEBUG] Test Socket Status:');
        console.log('  - Connected:', window.testSocketManager?.isConnected());
        console.log('  - Test Mode:', window.testSocketManager?.isTestMode);
        console.log('  - Socket State:', window.testSocketManager?.socket?.readyState);
        console.log('  - Reconnect Attempts:', window.testSocketManager?.reconnectAttempts);
        
        const states = ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'];
        if (window.testSocketManager?.socket) {
            console.log('  - Socket State Name:', states[window.testSocketManager.socket.readyState] || 'UNKNOWN');
        }
    },

    // Force connection
    connect: function() {
        console.log('🔌 [DEBUG] Forcing test socket connection...');
        if (window.testSocketManager) {
            window.testSocketManager.connect();
        } else {
            console.error('❌ [DEBUG] testSocketManager not available');
        }
    },

    // Test basic event
    testEvent: function() {
        console.log('📤 [DEBUG] Sending test event...');
        if (window.testSocketManager) {
            const result = window.testSocketManager.sendEvent({
                type: 'TEST_EVENT',
                message: 'Debug console test event',
                source: 'browser-console',
                timestamp: new Date().toISOString()
            });
            console.log(result ? '✅ Event sent successfully' : '❌ Event failed to send');
            return result;
        } else {
            console.error('❌ [DEBUG] testSocketManager not available');
            return false;
        }
    },

    // Test security violation
    securityViolation: function(violationType = 'TAB_SWITCH') {
        console.log(`🚨 [DEBUG] Sending security violation: ${violationType}`);
        if (window.testSocketManager) {
            const result = window.testSocketManager.sendEvent({
                type: 'SECURITY_VIOLATION',
                data: {
                    violationType: violationType,
                    severity: 'HIGH',
                    description: `Console debug test of ${violationType}`,
                    url: window.location.href,
                    userAgent: navigator.userAgent,
                    timestamp: new Date().toISOString()
                }
            });
            console.log(result ? '✅ Security violation sent' : '❌ Security violation failed');
            return result;
        } else {
            console.error('❌ [DEBUG] testSocketManager not available');
            return false;
        }
    },

    // Test exam events
    examStart: function() {
        console.log('🎯 [DEBUG] Sending exam start event...');
        if (window.testSocketManager) {
            const result = window.testSocketManager.sendEvent({
                type: 'EXAM_START',
                data: {
                    examId: 'DEBUG_EXAM_123',
                    studentId: 'DEBUG_STUDENT_456',
                    timestamp: new Date().toISOString(),
                    examTitle: 'Debug Test Exam',
                    duration: 60,
                    totalQuestions: 10
                }
            });
            console.log(result ? '✅ Exam start event sent' : '❌ Exam start event failed');
            return result;
        }
    },

    examEnd: function() {
        console.log('🏁 [DEBUG] Sending exam end event...');
        if (window.testSocketManager) {
            const result = window.testSocketManager.sendEvent({
                type: 'EXAM_END',
                data: {
                    examId: 'DEBUG_EXAM_123',
                    studentId: 'DEBUG_STUDENT_456',
                    timestamp: new Date().toISOString(),
                    duration: '00:15:30',
                    questionsAttempted: 8,
                    finalSubmission: true
                }
            });
            console.log(result ? '✅ Exam end event sent' : '❌ Exam end event failed');
            return result;
        }
    },

    // Security mode activation
    activateSecurityMode: function() {
        console.log('🛡️ [DEBUG] Activating security mode...');
        if (window.testSocketManager) {
            const result = window.testSocketManager.sendEvent({
                type: 'SECURITY_MODE_ACTIVATED',
                data: {
                    examId: 'DEBUG_EXAM_123',
                    studentId: 'DEBUG_STUDENT_456',
                    sessionId: 'DEBUG_SESSION_789',
                    timestamp: new Date().toISOString(),
                    features: ['fullscreen', 'tab-monitoring', 'copy-paste-prevention', 'right-click-disabled']
                }
            });
            console.log(result ? '✅ Security mode activated' : '❌ Security mode activation failed');
            return result;
        }
    },

    deactivateSecurityMode: function() {
        console.log('🛡️ [DEBUG] Deactivating security mode...');
        if (window.testSocketManager) {
            const result = window.testSocketManager.sendEvent({
                type: 'SECURITY_MODE_DEACTIVATED',
                data: {
                    examId: 'DEBUG_EXAM_123',
                    studentId: 'DEBUG_STUDENT_456',
                    sessionId: 'DEBUG_SESSION_789',
                    timestamp: new Date().toISOString(),
                    reason: 'debug_test_complete',
                    duration: '00:05:00'
                }
            });
            console.log(result ? '✅ Security mode deactivated' : '❌ Security mode deactivation failed');
            return result;
        }
    },

    // Test multiple violations
    testMultipleViolations: function() {
        console.log('🔄 [DEBUG] Testing multiple security violations...');
        const violations = ['TAB_SWITCH', 'FULLSCREEN_EXIT', 'COPY_ATTEMPT', 'CONTEXT_MENU', 'PRINT_SCREEN_ATTEMPT'];
        let successCount = 0;
        
        violations.forEach((violation, index) => {
            setTimeout(() => {
                const result = this.securityViolation(violation);
                if (result) successCount++;
                
                if (index === violations.length - 1) {
                    console.log(`✅ [DEBUG] Multiple violations test complete: ${successCount}/${violations.length} sent`);
                }
            }, index * 500);
        });
    },

    // Test complete exam flow
    testCompleteFlow: function() {
        console.log('🎬 [DEBUG] Testing complete exam flow...');
        
        // Step 1: Activate security mode
        setTimeout(() => {
            this.activateSecurityMode();
        }, 500);
        
        // Step 2: Start exam
        setTimeout(() => {
            this.examStart();
        }, 1000);
        
        // Step 3: Trigger some violations
        setTimeout(() => {
            this.securityViolation('TAB_SWITCH');
        }, 1500);
        
        setTimeout(() => {
            this.securityViolation('FULLSCREEN_EXIT');
        }, 2000);
        
        // Step 4: End exam
        setTimeout(() => {
            this.examEnd();
        }, 2500);
        
        // Step 5: Deactivate security mode
        setTimeout(() => {
            this.deactivateSecurityMode();
        }, 3000);
        
        console.log('🎬 [DEBUG] Complete flow test initiated - check test server for events');
    },

    // Stress test
    stressTest: function(eventCount = 20) {
        console.log(`⚡ [DEBUG] Starting stress test with ${eventCount} events...`);
        let sentCount = 0;
        
        for (let i = 0; i < eventCount; i++) {
            setTimeout(() => {
                const violations = ['TAB_SWITCH', 'FULLSCREEN_EXIT', 'COPY_ATTEMPT', 'CONTEXT_MENU'];
                const violation = violations[i % violations.length];
                const result = this.securityViolation(violation);
                if (result) sentCount++;
                
                if (i === eventCount - 1) {
                    console.log(`⚡ [DEBUG] Stress test complete: ${sentCount}/${eventCount} events sent`);
                }
            }, i * 100);
        }
    },

    // Help
    help: function() {
        console.log(`
🔧 [DEBUG] Available Test Functions:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📊 Status & Connection:
  testSocketDebug.status()                 - Check connection status
  testSocketDebug.connect()                - Force reconnection

📤 Basic Testing:
  testSocketDebug.testEvent()              - Send test event
  testSocketDebug.securityViolation(type) - Send security violation
  
🎯 Exam Events:
  testSocketDebug.examStart()              - Send exam start event
  testSocketDebug.examEnd()                - Send exam end event
  
🛡️ Security Mode:
  testSocketDebug.activateSecurityMode()   - Activate security monitoring
  testSocketDebug.deactivateSecurityMode() - Deactivate security monitoring
  
🔄 Batch Testing:
  testSocketDebug.testMultipleViolations() - Send multiple violations
  testSocketDebug.testCompleteFlow()       - Full exam flow test
  testSocketDebug.stressTest(count)        - Stress test with count events
  
❓ Help:
  testSocketDebug.help()                   - Show this help

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
💡 Example Usage:
  testSocketDebug.status()
  testSocketDebug.testEvent()
  testSocketDebug.securityViolation('TAB_SWITCH')
  testSocketDebug.testCompleteFlow()
        `);
    }
};

// Initial status check
console.log('✅ [DEBUG] Debug script loaded! Type testSocketDebug.help() for available commands');
console.log('📊 [DEBUG] Current status:');
window.testSocketDebug.status();

// Auto-connect if not connected
if (!window.testSocketManager?.isConnected()) {
    console.log('🔌 [DEBUG] Auto-connecting to test socket...');
    setTimeout(() => {
        window.testSocketDebug.connect();
    }, 1000);
}

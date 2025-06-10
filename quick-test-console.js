// =======================================================
// QUICK TEST SCRIPT FOR EXAM PORTAL SECURITY SOCKET
// =======================================================
// Copy and paste this entire script into the browser console
// while on the exam portal (localhost:3001)

console.log('🚀 [QUICK-TEST] Starting security socket integration test...');

// Wait a moment for the page to fully load
setTimeout(() => {
    console.log('📊 [QUICK-TEST] Checking testSocketManager availability...');
    
    if (typeof window.testSocketManager === 'undefined') {
        console.error('❌ [QUICK-TEST] testSocketManager not found!');
        console.log('💡 [QUICK-TEST] Make sure you are on the exam portal page (localhost:3001)');
        return;
    }
    
    console.log('✅ [QUICK-TEST] testSocketManager found!');
    
    // Check connection status
    const isConnected = window.testSocketManager.isConnected();
    console.log(`📡 [QUICK-TEST] Connection status: ${isConnected ? 'CONNECTED' : 'NOT CONNECTED'}`);
    
    if (!isConnected) {
        console.log('🔌 [QUICK-TEST] Attempting to connect...');
        window.testSocketManager.connect();
        
        // Wait for connection and then test
        setTimeout(() => {
            testSocketFunctionality();
        }, 3000);
    } else {
        testSocketFunctionality();
    }
    
    function testSocketFunctionality() {
        console.log('🧪 [QUICK-TEST] Testing socket functionality...');
        
        // Test 1: Simple event
        console.log('📤 [TEST-1] Sending test event...');
        const result1 = window.testSocketManager.sendEvent({
            type: 'QUICK_TEST',
            message: 'Browser console quick test',
            timestamp: new Date().toISOString()
        });
        console.log(result1 ? '✅ [TEST-1] Success' : '❌ [TEST-1] Failed');
        
        // Test 2: Security violation
        setTimeout(() => {
            console.log('🚨 [TEST-2] Sending security violation event...');
            const result2 = window.testSocketManager.sendEvent({
                type: 'SECURITY_VIOLATION',
                data: {
                    violationType: 'TAB_SWITCH',
                    severity: 'HIGH',
                    description: 'Quick test security violation',
                    timestamp: new Date().toISOString()
                }
            });
            console.log(result2 ? '✅ [TEST-2] Success' : '❌ [TEST-2] Failed');
        }, 1000);
        
        // Test 3: Exam event
        setTimeout(() => {
            console.log('🎯 [TEST-3] Sending exam event...');
            const result3 = window.testSocketManager.sendEvent({
                type: 'EXAM_START',
                data: {
                    examId: 'QUICK_TEST_EXAM',
                    studentId: 'QUICK_TEST_STUDENT',
                    timestamp: new Date().toISOString()
                }
            });
            console.log(result3 ? '✅ [TEST-3] Success' : '❌ [TEST-3] Failed');
            
            // Final status
            setTimeout(() => {
                console.log('🏁 [QUICK-TEST] Test sequence complete!');
                console.log('💡 [QUICK-TEST] Check the test socket server output for received events');
                console.log('🔧 [QUICK-TEST] For more detailed testing, use: testSocketDebug.help()');
            }, 1000);
        }, 2000);
    }
    
}, 2000);

// Also make the debug functions available
window.quickTest = {
    status: () => {
        console.log('📊 [STATUS] TestSocket Manager Status:');
        console.log('  - Available:', typeof window.testSocketManager !== 'undefined');
        console.log('  - Connected:', window.testSocketManager?.isConnected());
        console.log('  - Connecting:', window.testSocketManager?.isConnecting);
        console.log('  - Test Mode:', window.testSocketManager?.isTestMode);
        console.log('  - Reconnect Attempts:', window.testSocketManager?.reconnectAttempts);
    },
    
    connect: () => {
        console.log('🔌 [CONNECT] Forcing connection...');
        window.testSocketManager?.connect();
    },
    
    disconnect: () => {
        console.log('🔌 [DISCONNECT] Disconnecting...');
        window.testSocketManager?.disconnect();
    },
    
    testEvent: () => {
        console.log('📤 [EVENT] Sending test event...');
        const result = window.testSocketManager?.sendEvent({
            type: 'MANUAL_TEST',
            message: 'Manual test from quickTest functions',
            timestamp: new Date().toISOString()
        });
        console.log(result ? '✅ Event sent' : '❌ Event failed');
    }
};

console.log('✅ [QUICK-TEST] Quick test functions loaded!');
console.log('💡 [QUICK-TEST] Available functions: quickTest.status(), quickTest.connect(), quickTest.testEvent()');

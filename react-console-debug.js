// =======================================================
// DEBUG SCRIPT - PASTE INTO REACT APP CONSOLE
// =======================================================
// Open http://localhost:3001 and paste this in the browser console

console.log('🔍 [DEBUG] Checking testSocketManager availability...');

// Check if testSocketManager exists
if (typeof window.testSocketManager === 'undefined') {
    console.error('❌ [DEBUG] window.testSocketManager is undefined!');
    console.log('🔍 [DEBUG] Checking global variables:');
    console.log('  - window keys containing "socket":', Object.keys(window).filter(k => k.toLowerCase().includes('socket')));
    console.log('  - window keys containing "test":', Object.keys(window).filter(k => k.toLowerCase().includes('test')));
} else {
    console.log('✅ [DEBUG] window.testSocketManager found!');
    console.log('📊 [DEBUG] testSocketManager properties:');
    console.log('  - Type:', typeof window.testSocketManager);
    console.log('  - Constructor:', window.testSocketManager.constructor.name);
    console.log('  - Methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(window.testSocketManager)));
    console.log('  - isConnected:', typeof window.testSocketManager.isConnected);
    console.log('  - connect:', typeof window.testSocketManager.connect);
    console.log('  - sendEvent:', typeof window.testSocketManager.sendEvent);
    
    // Test connection status
    try {
        const isConnected = window.testSocketManager.isConnected();
        console.log('📡 [DEBUG] Connection status:', isConnected);
        console.log('🔧 [DEBUG] Test mode:', window.testSocketManager.isTestMode);
        console.log('🔄 [DEBUG] Reconnect attempts:', window.testSocketManager.reconnectAttempts);
        console.log('🔌 [DEBUG] Is connecting:', window.testSocketManager.isConnecting);
        
        if (window.testSocketManager.socket) {
            console.log('🌐 [DEBUG] Socket state:', window.testSocketManager.socket.readyState);
            const states = ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'];
            console.log('🌐 [DEBUG] Socket state name:', states[window.testSocketManager.socket.readyState]);
        } else {
            console.log('🌐 [DEBUG] No socket object found');
        }
        
    } catch (error) {
        console.error('❌ [DEBUG] Error checking connection status:', error);
    }
}

// Try to connect manually
console.log('🔌 [DEBUG] Attempting manual connection...');
try {
    if (window.testSocketManager) {
        window.testSocketManager.connect();
        console.log('✅ [DEBUG] Connect method called');
        
        // Check status after connection attempt
        setTimeout(() => {
            console.log('📊 [DEBUG] Status after connection attempt:');
            console.log('  - Connected:', window.testSocketManager.isConnected());
            console.log('  - Test mode:', window.testSocketManager.isTestMode);
            console.log('  - Connecting:', window.testSocketManager.isConnecting);
            
            // Try to send a test event
            if (window.testSocketManager.isConnected()) {
                console.log('📤 [DEBUG] Sending test event...');
                const result = window.testSocketManager.sendEvent({
                    type: 'CONSOLE_DEBUG_TEST',
                    message: 'Test from browser console debug script',
                    timestamp: new Date().toISOString()
                });
                console.log('📤 [DEBUG] Send result:', result);
            } else {
                console.log('⚠️ [DEBUG] Not connected, cannot send test event');
            }
        }, 3000);
        
    } else {
        console.error('❌ [DEBUG] testSocketManager not available for connection');
    }
} catch (error) {
    console.error('❌ [DEBUG] Error during manual connection:', error);
}

// Create manual test functions
window.manualTest = {
    connect: () => {
        console.log('🔌 [MANUAL] Connecting...');
        window.testSocketManager?.connect();
    },
    
    status: () => {
        console.log('📊 [MANUAL] Status check:');
        console.log('  - Available:', !!window.testSocketManager);
        console.log('  - Connected:', window.testSocketManager?.isConnected());
        console.log('  - Test mode:', window.testSocketManager?.isTestMode);
        console.log('  - Connecting:', window.testSocketManager?.isConnecting);
        console.log('  - Reconnect attempts:', window.testSocketManager?.reconnectAttempts);
    },
    
    send: (type = 'MANUAL_TEST') => {
        console.log(`📤 [MANUAL] Sending ${type} event...`);
        const result = window.testSocketManager?.sendEvent({
            type: type,
            message: 'Manual test event',
            timestamp: new Date().toISOString(),
            source: 'manual-console-test'
        });
        console.log('📤 [MANUAL] Result:', result);
        return result;
    },
    
    disconnect: () => {
        console.log('🔌 [MANUAL] Disconnecting...');
        window.testSocketManager?.disconnect();
    },
    
    reset: () => {
        console.log('🔄 [MANUAL] Resetting connection...');
        window.testSocketManager?.resetConnection();
    }
};

console.log('🔧 [DEBUG] Manual test functions created:');
console.log('  - manualTest.connect() - Connect to socket');
console.log('  - manualTest.status() - Check status');
console.log('  - manualTest.send(type) - Send test event');
console.log('  - manualTest.disconnect() - Disconnect');
console.log('  - manualTest.reset() - Reset connection');
console.log('💡 [DEBUG] Use these functions to manually test the connection');

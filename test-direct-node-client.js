const WebSocket = require('ws');

console.log('🧪 [DIRECT-TEST] Connecting to test socket server...');

const ws = new WebSocket('ws://localhost:50505');

ws.on('open', function open() {
    console.log('✅ [DIRECT-TEST] Connected to test server');
    
    // Send a test event immediately
    const testEvent = {
        type: 'DIRECT_TEST',
        message: 'Direct test from Node.js client',
        timestamp: new Date().toISOString(),
        source: 'direct-node-test',
        eventId: 'test-001'
    };
    
    console.log('📤 [DIRECT-TEST] Sending test event:', testEvent);
    ws.send(JSON.stringify(testEvent));
    
    // Send a few more test events
    setTimeout(() => {
        const securityEvent = {
            type: 'SECURITY_EVENT',
            eventType: 'TEST_KEYBOARD_VIOLATION',
            timestamp: new Date().toISOString(),
            source: 'direct-node-test',
            eventId: 'test-002',
            details: {
                key: 'F12',
                violationType: 'DEV_TOOLS'
            }
        };
        console.log('📤 [DIRECT-TEST] Sending security event:', securityEvent);
        ws.send(JSON.stringify(securityEvent));
    }, 1000);
    
    setTimeout(() => {
        const examEvent = {
            type: 'EXAM_EVENT',
            eventType: 'EXAM_START',
            timestamp: new Date().toISOString(),
            source: 'direct-node-test',
            eventId: 'test-003',
            examId: 'test-exam-123',
            userId: 'test-user-456'
        };
        console.log('📤 [DIRECT-TEST] Sending exam event:', examEvent);
        ws.send(JSON.stringify(examEvent));
        
        // Close connection after test
        setTimeout(() => {
            console.log('🔌 [DIRECT-TEST] Closing connection');
            ws.close();
        }, 1000);
    }, 2000);
});

ws.on('message', function message(data) {
    console.log('📨 [DIRECT-TEST] Received from server:', data.toString());
});

ws.on('close', function close() {
    console.log('🔌 [DIRECT-TEST] Connection closed');
    process.exit(0);
});

ws.on('error', function error(err) {
    console.error('❌ [DIRECT-TEST] Connection error:', err);
    process.exit(1);
});

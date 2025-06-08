#!/usr/bin/env node

/**
 * Simple Node.js WebSocket client to test our test socket server
 */

import WebSocket from 'ws';

console.log('🧪 Starting Node.js WebSocket client test...');

const socket = new WebSocket('ws://localhost:50505');

socket.on('open', () => {
  console.log('✅ Connected to test socket server!');
  
  // Send initial connection event
  const event = {
    type: 'NODE_CLIENT_TEST',
    message: 'Test from Node.js WebSocket client',
    timestamp: new Date().toISOString(),
    source: 'node-client-test'
  };
  
  socket.send(JSON.stringify(event));
  console.log('📤 Initial event sent:', event.type);
  
  // Send a few more test events
  setTimeout(() => {
    const securityEvent = {
      type: 'SECURITY_EVENT',
      eventType: 'test_security',
      message: 'Test security event from Node.js',
      timestamp: new Date().toISOString(),
      source: 'node-client-test',
      examId: 'test-exam-123'
    };
    
    socket.send(JSON.stringify(securityEvent));
    console.log('📤 Security event sent:', securityEvent.eventType);
  }, 1000);
  
  setTimeout(() => {
    socket.close();
    console.log('🔌 Connection closed by client');
    process.exit(0);
  }, 3000);
});

socket.on('message', (data) => {
  try {
    const parsed = JSON.parse(data);
    console.log('📨 Received response:', parsed);
  } catch (error) {
    console.log('📨 Received raw message:', data.toString());
  }
});

socket.on('close', (code, reason) => {
  console.log(`🔌 Connection closed: ${code} ${reason}`);
});

socket.on('error', (error) => {
  console.error('❌ WebSocket error:', error.message);
  process.exit(1);
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n🛑 Interrupted by user');
  if (socket.readyState === WebSocket.OPEN) {
    socket.close();
  }
  process.exit(0);
});

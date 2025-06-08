console.log('🧪 Starting simple WebSocket test...');

import WebSocket from 'ws';

const socket = new WebSocket('ws://localhost:50505');

socket.on('open', () => {
  console.log('✅ Connected!');
  socket.send(JSON.stringify({
    type: 'TEST',
    message: 'Hello from Node.js',
    timestamp: new Date().toISOString()
  }));
  setTimeout(() => socket.close(), 2000);
});

socket.on('error', (error) => {
  console.error('❌ Error:', error.message);
});

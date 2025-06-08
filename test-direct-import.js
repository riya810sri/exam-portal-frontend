import testSocketManager from './src/config/testSocketConfig.js';

console.log('🧪 Direct import test of testSocketManager');

// Test connection
console.log('🔌 Attempting connection...');
testSocketManager.connect();

// Wait a bit then send test event
setTimeout(() => {
  console.log('📤 Sending test event...');
  testSocketManager.sendEvent({
    type: 'DIRECT_IMPORT_TEST',
    message: 'Test from direct Node.js import',
    timestamp: new Date().toISOString()
  });
}, 2000);

// Keep process alive for a few seconds
setTimeout(() => {
  console.log('✅ Test completed');
  process.exit(0);
}, 5000);

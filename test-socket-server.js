#!/usr/bin/env node

/**
 * Test WebSocket Server for Security Events
 * 
 * This is a simple test server that runs on localhost:50505
 * to receive and log all security events from the exam portal frontend.
 * 
 * Usage: node test-socket-server.js
 */

import { WebSocketServer } from 'ws';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get __dirname equivalent for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, 'test-logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir);
}

// Create log file with timestamp
const logFile = path.join(logsDir, `security-events-${new Date().toISOString().split('T')[0]}.log`);

// Function to log messages both to console and file
function log(message, data = null) {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] ${message}`;
  
  console.log(logMessage);
  if (data) {
    console.log(JSON.stringify(data, null, 2));
  }
  
  // Write to log file
  fs.appendFileSync(logFile, logMessage + '\n');
  if (data) {
    fs.appendFileSync(logFile, JSON.stringify(data, null, 2) + '\n');
  }
}

// Create WebSocket server
const wss = new WebSocketServer({ 
  port: 50505,
  host: '0.0.0.0'  // Listen on all interfaces
});

log('🔌 Test WebSocket Server started on localhost:50505');
log('🌐 Server listening on all interfaces (0.0.0.0:50505)');
log(`📝 Logs will be saved to: ${logFile}`);

// Track connected clients
let connectedClients = 0;
const clientSessions = new Map();

wss.on('connection', function connection(ws, req) {
  connectedClients++;
  const clientId = `client-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const clientInfo = {
    id: clientId,
    connectedAt: new Date().toISOString(),
    remoteAddress: req.socket.remoteAddress,
    userAgent: req.headers['user-agent']
  };
  
  clientSessions.set(ws, clientInfo);
  
  log(`✅ New client connected: ${clientId}`, {
    totalClients: connectedClients,
    clientInfo
  });

  // Send welcome message
  ws.send(JSON.stringify({
    type: 'WELCOME',
    message: 'Connected to Test Security Events Server',
    clientId: clientId,
    timestamp: new Date().toISOString()
  }));

  ws.on('message', function incoming(message) {
    try {
      let data;
      
      // Try to parse as JSON, fall back to string
      try {
        data = JSON.parse(message);
      } catch (e) {
        data = { raw_message: message.toString() };
      }
      
      const clientInfo = clientSessions.get(ws);
      
      log(`🔔 Security Event Received from ${clientInfo.id}:`, data);
      
      // Send acknowledgment back to client
      ws.send(JSON.stringify({
        type: 'ACK',
        message: 'Event received and logged',
        receivedAt: new Date().toISOString(),
        eventType: data.eventType || 'unknown'
      }));
      
    } catch (error) {
      log(`❌ Error processing message from ${clientSessions.get(ws)?.id || 'unknown'}:`, error);
    }
  });

  ws.on('close', function close() {
    const clientInfo = clientSessions.get(ws);
    connectedClients--;
    clientSessions.delete(ws);
    
    log(`❌ Client disconnected: ${clientInfo?.id || 'unknown'}`, {
      totalClients: connectedClients,
      sessionDuration: clientInfo ? 
        new Date() - new Date(clientInfo.connectedAt) : 'unknown'
    });
  });

  ws.on('error', function error(err) {
    const clientInfo = clientSessions.get(ws);
    log(`💥 WebSocket error for ${clientInfo?.id || 'unknown'}:`, err);
  });
});

wss.on('error', function error(err) {
  log('💥 Server error:', err);
});

// Graceful shutdown
process.on('SIGINT', () => {
  log('🛑 Shutting down test server...');
  
  // Close all client connections
  wss.clients.forEach(function each(ws) {
    ws.close();
  });
  
  wss.close(() => {
    log('✅ Test server shut down complete');
    process.exit(0);
  });
});

// Keep alive ping
setInterval(() => {
  wss.clients.forEach(function each(ws) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.ping();
    }
  });
}, 30000);

log('🚀 Test server ready to receive security events!');
log('💡 To test: Open the exam portal and start an exam');
log('📊 Stats will be logged to console and file');

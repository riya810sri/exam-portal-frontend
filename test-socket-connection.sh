#!/bin/bash

# Test Script for Security Event Socket on localhost:50505
# This script tests the WebSocket connection to the test server

echo "🔌 Testing WebSocket connection to localhost:50505"
echo "=========================================="

# Check if the port is open
if nc -z localhost 50505 2>/dev/null; then
    echo "✅ Port 50505 is open and accessible"
else
    echo "❌ Port 50505 is not accessible. Make sure your test server is running."
    echo "   To start a simple WebSocket test server on port 50505, you can use:"
    echo "   npm install -g ws"
    echo "   node -e \"const WebSocket = require('ws'); const wss = new WebSocket.Server({ port: 50505 }); console.log('Test server running on port 50505'); wss.on('connection', (ws) => { console.log('Client connected'); ws.on('message', (msg) => console.log('Received:', msg.toString())); });\""
    exit 1
fi

# Test WebSocket connection using curl if available
if command -v curl >/dev/null 2>&1; then
    echo "🔄 Testing WebSocket connection..."
    
    # Try to connect to the WebSocket
    timeout 5 curl -i -N \
        -H "Connection: Upgrade" \
        -H "Upgrade: websocket" \
        -H "Sec-WebSocket-Key: test" \
        -H "Sec-WebSocket-Version: 13" \
        http://localhost:50505/ 2>/dev/null | head -n 10
    
    if [ $? -eq 0 ]; then
        echo "✅ WebSocket handshake appears to work"
    else
        echo "⚠️  WebSocket handshake test inconclusive"
    fi
else
    echo "⚠️  curl not available for WebSocket testing"
fi

echo ""
echo "📋 Test Server Setup Instructions:"
echo "=================================="
echo "1. Install Node.js WebSocket library: npm install -g ws"
echo "2. Create a simple test server:"
echo ""
echo "cat > test-server.js << 'EOF'"
echo "const WebSocket = require('ws');"
echo ""
echo "const wss = new WebSocket.Server({ port: 50505 });"
echo ""
echo "console.log('🚀 Test WebSocket server running on ws://localhost:50505');"
echo ""
echo "wss.on('connection', function connection(ws, req) {"
echo "  console.log('🔌 New client connected from:', req.socket.remoteAddress);"
echo "  "
echo "  // Send welcome message"
echo "  ws.send(JSON.stringify({"
echo "    type: 'WELCOME',"
echo "    message: 'Connected to test security event server',"
echo "    timestamp: new Date().toISOString()"
echo "  }));"
echo "  "
echo "  // Handle incoming messages"
echo "  ws.on('message', function incoming(data) {"
echo "    try {"
echo "      const event = JSON.parse(data);"
echo "      console.log('📨 Security Event Received:');"
echo "      console.log('   Type:', event.type);"
echo "      console.log('   Source:', event.source);"
echo "      console.log('   ExamId:', event.examId);"
echo "      console.log('   UserId:', event.userId);"
echo "      console.log('   Time:', event.timestamp);"
echo "      console.log('   Data:', JSON.stringify(event.data, null, 2));"
echo "      console.log('---');"
echo "      "
echo "      // Echo back confirmation"
echo "      ws.send(JSON.stringify({"
echo "        type: 'ACK',"
echo "        originalType: event.type,"
echo "        message: 'Event received and logged',"
echo "        timestamp: new Date().toISOString()"
echo "      }));"
echo "    } catch (error) {"
echo "      console.error('❌ Error parsing message:', error);"
echo "      console.log('Raw message:', data.toString());"
echo "    }"
echo "  });"
echo "  "
echo "  ws.on('close', function close() {"
echo "    console.log('🔌 Client disconnected');"
echo "  });"
echo "  "
echo "  ws.on('error', function error(err) {"
echo "    console.error('❌ WebSocket error:', err);"
echo "  });"
echo "});"
echo ""
echo "wss.on('error', function error(err) {"
echo "  console.error('❌ Server error:', err);"
echo "});"
echo "EOF"
echo ""
echo "3. Run the test server: node test-server.js"
echo "4. Open your exam portal and start an exam to see security events"
echo ""
echo "✨ The test server will log all security events from the exam portal!"

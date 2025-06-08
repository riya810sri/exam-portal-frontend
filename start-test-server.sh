#!/bin/bash

echo "🔌 Testing Socket Connection to localhost:50505"
echo "=================================="

# Check if node is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if ws package is available
if ! node -e "require('ws')" &> /dev/null; then
    echo "📦 Installing ws package..."
    npm install ws
fi

echo "🚀 Starting test socket server..."
echo "💡 Server will run on localhost:50505"
echo "📝 Logs will be saved to test-logs/ directory"
echo ""
echo "🛑 Press Ctrl+C to stop the server"
echo "=================================="

# Start the test server
node test-socket-server.js

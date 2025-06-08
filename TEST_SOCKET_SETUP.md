# Test Socket Security Events Setup

## Overview

This setup allows you to test security events from the exam portal frontend by sending them to a dedicated test server on `localhost:50505` via WebSocket connections.

## Components

### 1. Test Socket Configuration (`src/config/testSocketConfig.js`)
- Manages WebSocket connection to test server
- Sends all security events to localhost:50505
- Handles connection, reconnection, and error scenarios

### 2. Updated Security Utils (`src/utils/securityUtils.js`)
- Enhanced to send events to both regular API and test socket
- Dual reporting ensures no events are missed

### 3. Updated Exam Monitor (`src/utils/examMonitor.js`)
- Enhanced monitoring with test socket integration
- Sends real-time events during exam monitoring

### 4. Updated Exam Security Hook (`src/hooks/useExamSecurity.js`)
- Security mode activation/deactivation events sent to test socket
- Fullscreen management events tracked

### 5. Enhanced Question List (`src/pages/QuestionList.jsx`)
- Comprehensive security event tracking
- All user interactions monitored and sent to test server

## Test Server

### Starting the Test Server

```bash
# Option 1: Use the convenience script
./start-test-server.sh

# Option 2: Run directly
node test-socket-server.js
```

### Test Server Features

- **Real-time Logging**: All events logged to console and file
- **Event Acknowledgment**: Sends confirmation back to client
- **Session Tracking**: Monitors client connections and sessions
- **File Logging**: Events saved to `test-logs/security-events-YYYY-MM-DD.log`
- **Graceful Shutdown**: Handles Ctrl+C properly

## Security Events Tracked

### Exam Management Events
- `EXAM_START` - When exam begins
- `EXAM_MONITORING_STARTED` - When monitoring starts
- `EXAM_MONITORING_STOPPED` - When monitoring stops
- `EXAM_AUTO_SUBMIT` - When exam is auto-submitted due to violations

### Security Mode Events
- `SECURITY_MODE_ACTIVATED` - When security mode is enabled
- `SECURITY_MODE_DEACTIVATED` - When security mode is disabled

### User Interaction Events
- `QUESTION_NAVIGATE` - When user navigates between questions
- `ANSWER_SUBMIT` - When user submits an answer

### Security Violation Events
- `COPY_ATTEMPT` - Copy attempt detected
- `PASTE_ATTEMPT` - Paste attempt detected
- `CUT_ATTEMPT` - Cut attempt detected
- `FULLSCREEN_EXIT` - Fullscreen mode exited
- `FULLSCREEN_ENTER` - Fullscreen mode entered
- `TAB_SWITCH` - Tab visibility change (switching tabs)
- `WINDOW_BLUR` - Window lost focus
- `WINDOW_FOCUS` - Window gained focus
- `CONTEXT_MENU_ATTEMPT` - Right-click context menu attempt
- `PRINT_SCREEN_ATTEMPT` - Print Screen key pressed
- `F12_ATTEMPT` - F12 (Developer Tools) key pressed
- `ALT_TAB_ATTEMPT` - Alt+Tab combination pressed
- `CTRL_SHIFT_I_ATTEMPT` - Ctrl+Shift+I (Dev Tools) combination
- `SELECT_ALL_ATTEMPT` - Ctrl+A (Select All) combination
- `SECURITY_VIOLATION` - General security violation
- `MAX_VIOLATIONS_REACHED` - Maximum violations exceeded

### Monitoring Events
- `KEY_PRESS` - Specific key presses (Tab, Alt, Ctrl, PrintScreen, F12)
- `SHORTCUT_DETECTED` - Keyboard shortcut combinations
- `TAB_VISIBILITY_CHANGE` - Tab visibility state changes
- `ACTIVITY_SUMMARY` - Summary of user activity during exam

## Usage

### 1. Start the Test Server
```bash
./start-test-server.sh
```

### 2. Open the Exam Portal
Navigate to your exam portal in the browser

### 3. Start an Exam
Begin any exam as a non-admin user

### 4. Perform Test Actions
Try various security-triggering actions:
- Press F12
- Press Print Screen
- Try to copy/paste (Ctrl+C/Ctrl+V)
- Switch tabs (Alt+Tab)
- Exit fullscreen
- Right-click for context menu
- Navigate between questions
- Submit answers

### 5. Monitor Test Server Output
Watch the console output and check the log files in `test-logs/` directory

## Example Event Output

```json
{
  "eventType": "SECURITY_VIOLATION",
  "examId": "exam123",
  "violationCount": 1,
  "maxViolations": 3,
  "currentQuestionIndex": 5,
  "totalQuestions": 20,
  "timestamp": "2025-06-08T10:30:00.000Z"
}
```

## Log Files

Events are automatically saved to:
- `test-logs/security-events-YYYY-MM-DD.log`
- Includes timestamps and full event data
- New file created daily

## Troubleshooting

### Connection Issues
- Ensure test server is running on localhost:50505
- Check browser console for WebSocket errors
- Verify no firewall blocking localhost connections

### Missing Events
- Check browser console for JavaScript errors
- Ensure security mode is activated (non-admin users only)
- Verify exam is properly started

### Server Issues
- Install Node.js if not available
- Install ws package: `npm install ws`
- Check port 50505 is not in use by another application

## Development Notes

- Test socket events are sent in addition to regular API calls
- No impact on existing functionality
- Events are only sent when test server is running and connected
- Graceful degradation if test server is not available

This setup provides comprehensive testing and monitoring of all security events in the exam portal frontend.

# Test Socket Integration - Real Exam Flow Test

## Test Plan

This document outlines the steps to test security event integration between the exam portal frontend and the test socket server.

## Prerequisites
1. ✅ Test socket server running on localhost:50505
2. ✅ React dev server running on localhost:3001
3. ✅ Fixed testSocketManager method calls (sendEvent instead of sendSecurityEvent)

## Test Scenario: Student Taking an Exam

### Step 1: Login as Student
- Navigate to http://localhost:3001
- Login with student credentials
- **Expected Events:** None (security events only trigger during exam)

### Step 2: Navigate to Available Exams
- Go to available exams page
- Select an exam to start
- **Expected Events:** None (security events only trigger during exam)

### Step 3: Start Exam (Security Mode Activation)
- Click "Start Exam" or "Continue Exam"
- **Expected Events:**
  - `SECURITY_MODE_ACTIVATED` from useExamSecurity hook
  - `CONNECTION` event from testSocketManager

### Step 4: During Exam (Trigger Security Events)
Once in exam mode, test these security violations:

#### 4a. Fullscreen Exit
- Press `Escape` key to exit fullscreen
- **Expected Events:**
  - `FULLSCREEN_EXIT` from ExamSecurityMode

#### 4b. Tab Switch Detection
- Try to switch tabs (Alt+Tab or click browser tab)
- **Expected Events:**
  - `TAB_SWITCH` from ExamSecurityMode
  - `VISIBILITY_CHANGE` from ExamSecurityMode

#### 4c. Keyboard Security Violations
- Try forbidden keys: F12, Ctrl+Shift+I, Ctrl+C, Ctrl+V, Print Screen
- **Expected Events:**
  - `KEYBOARD_SECURITY_VIOLATION` from ExamSecurityMode

#### 4d. Right Click / Context Menu
- Right-click anywhere on the page
- **Expected Events:**
  - `CONTEXT_MENU_ATTEMPT` from ExamSecurityMode

#### 4e. Mouse Violations
- Try middle mouse button click
- **Expected Events:**
  - `MOUSE_VIOLATION` from ExamSecurityMode

### Step 5: Exam Completion
- Submit exam or let it auto-complete
- **Expected Events:**
  - `SECURITY_MODE_DEACTIVATED` from useExamSecurity hook

## Debug Commands

### Check Browser Console
```javascript
// These should be available in browser console during exam:
window.testSocketDebug.status()
window.testSocketDebug.connect()
window.testSocketDebug.sendTestEvent()
```

### Monitor Test Socket Server
```bash
# Watch test socket server logs in real-time
tail -f /save_data/abhi/Projects/exam-portal-frontend/test-logs/security-events-2025-06-08.log
```

### Check React Dev Server Console
Look for console logs with:
- `[TEST-SOCKET]`
- `[ExamSecurityMode]`
- `[useExamSecurity]`

## Current Status

✅ Test socket server successfully receives connections and events
✅ Fixed method name issues (sendEvent vs sendSecurityEvent)
⏳ **TESTING NEEDED:** Real exam flow to verify security event generation

## Next Steps

1. Login to exam portal as student
2. Start an exam to activate security mode
3. Deliberately trigger security violations
4. Monitor test socket server logs for received events
5. Debug any missing events by checking browser console logs

## Expected Test Socket Server Output Format

```json
{
  "type": "SECURITY_EVENT",
  "eventType": "FULLSCREEN_EXIT", 
  "examId": "actual-exam-id",
  "eventData": {...},
  "component": "ExamSecurityMode",
  "timestamp": "2025-06-08T12:39:47.330Z"
}
```

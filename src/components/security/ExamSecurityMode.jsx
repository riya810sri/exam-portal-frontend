import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useSnackbar } from 'notistack';
import { Alert, Button, Box, Typography, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { Fullscreen } from '@mui/icons-material';
import { useParams } from 'react-router-dom';
import examAttendanceApi from '../../api/examAttendanceApi';
import testSocketManager from '../../config/testSocketConfig';
import pasteBlocker from '../../utils/pasteBlocker';
import '../../utils/noPasteStyles.css';

/**
 * ExamSecurityMode component that handles security features during exam
 * @param {Object} props
 * @param {boolean} props.isActive - Whether security mode is active
 * @param {boolean} props.isAdmin - Whether current user is admin
 * @param {function} props.onExit - Callback when user exits security mode (via Escape)
 * @param {boolean} props.examSubmitted - Whether the exam has been submitted
 * @param {React.ReactNode} props.children - Child components to render
 */
const ExamSecurityMode = ({ isActive, isAdmin, onExit, examSubmitted, children }) => {
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [fullScreenError, setFullScreenError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [showFullscreenDialog, setShowFullscreenDialog] = useState(false);
  const [isBlurred, setIsBlurred] = useState(false);
  const [blurIntensity, setBlurIntensity] = useState(10);
  const [escapePressed, setEscapePressed] = useState(false); // Track ESC key presses
  const { enqueueSnackbar } = useSnackbar();
  const { examId } = useParams();
  
  // Track if exam has been submitted to prevent multiple notifications
  const [isExamSubmitted, setIsExamSubmitted] = useState(examSubmitted || false);
  const fullscreenAttempted = useRef(false);

  // Debug mode for testing (enable with URL parameter ?debug=true)
  const isDebugMode = new URLSearchParams(window.location.search).get('debug') === 'true';
  
  // Global testing functions for debug mode
  useEffect(() => {
    if (isDebugMode) {
      // Add global test functions for debugging
      window.testScreenshotBlocking = {
        testPrintScreen: () => {
          console.log('🧪 Testing PrintScreen simulation');
          document.dispatchEvent(new KeyboardEvent('keydown', {
            key: 'PrintScreen',
            keyCode: 44,
            bubbles: true
          }));
        },
        
        testFnCombo: () => {
          console.log('🧪 Testing Fn+Key simulation');
          document.dispatchEvent(new KeyboardEvent('keydown', {
            key: 'Unidentified',
            keyCode: 0,
            bubbles: true
          }));
        },
        
        testRapidKeys: () => {
          console.log('🧪 Testing rapid key sequence');
          for(let i = 0; i < 6; i++) {
            setTimeout(() => {
              document.dispatchEvent(new KeyboardEvent('keydown', {
                key: 'a',
                keyCode: 65,
                bubbles: true
              }));
            }, i * 80);
          }
        },
        
        testClipboard: async () => {
          console.log('🧪 Testing clipboard monitoring');
          try {
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 1;
            const ctx = canvas.getContext('2d');
            ctx.fillRect(0, 0, 1, 1);
            canvas.toBlob(async (blob) => {
              await navigator.clipboard.write([
                new ClipboardItem({ 'image/png': blob })
              ]);
              console.log('🧪 Image added to clipboard for testing');
            });
          } catch (error) {
            console.log('🧪 Clipboard test failed (expected in some browsers):', error);
          }
        },
        
        testBlankScreen: () => {
          console.log('🧪 Testing blank screen protection');
          // Simulate a direct screenshot attempt that will trigger blank screen
          document.dispatchEvent(new KeyboardEvent('keydown', {
            key: 'PrintScreen',
            keyCode: 44,
            bubbles: true
          }));
        },
        
        checkKeyHistory: () => {
          console.log('🧪 Key press history:', window.keyPressHistory || []);
        },
        
        showStatus: () => {
          console.log('🧪 Security Status:', {
            isActive,
            isAdmin,
            isExamSubmitted,
            isBlurred,
            blurIntensity,
            isFullScreen,
            debugMode: isDebugMode
          });
        }
      };
      
      console.log('🧪 DEBUG MODE ENABLED - Available test functions:');
      console.log('- window.testScreenshotBlocking.testPrintScreen()');
      console.log('- window.testScreenshotBlocking.testFnCombo()');
      console.log('- window.testScreenshotBlocking.testRapidKeys()');
      console.log('- window.testScreenshotBlocking.testClipboard()');
      console.log('- window.testScreenshotBlocking.testBlankScreen()');
      console.log('- window.testScreenshotBlocking.checkKeyHistory()');
      console.log('- window.testScreenshotBlocking.showStatus()');
    }
    
    return () => {
      if (isDebugMode && window.testScreenshotBlocking) {
        delete window.testScreenshotBlocking;
      }
    };
  }, [isDebugMode, isActive, isAdmin, isExamSubmitted, isBlurred, blurIntensity, isFullScreen]);

  // Check the current full-screen state from the DOM
  const checkFullScreenState = useCallback(() => {
    const isCurrentlyFullScreen = !!(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement
    );
    
    setIsFullScreen(isCurrentlyFullScreen);
    return isCurrentlyFullScreen;
  }, []);

  // Function to send security events to the server - MOVED BEFORE applyBlankScreen
  const sendSecurityEvent = useCallback((eventType, eventData) => {
    if (!isActive || isAdmin || isExamSubmitted || !examId) return;
    
    console.log(`[ExamSecurityMode] Sending security event: ${eventType}`);
    
    // Send to production backend
    examAttendanceApi.sendSecurityEvent(examId, eventType, eventData)
      .then(response => {
        console.log('[ExamSecurityMode] Security event sent:', response);
      })
      .catch(error => {
        console.error('[ExamSecurityMode] Failed to send security event:', error);
      });
    
    // Also send to test socket server for monitoring
    testSocketManager.sendEvent({
      type: 'SECURITY_EVENT',
      eventType: eventType,
      examId: examId,
      eventData: eventData,
      component: 'ExamSecurityMode',
      timestamp: new Date().toISOString()
    });
  }, [isActive, isAdmin, isExamSubmitted, examId]);

  // Enhanced blank screen protection for screenshots
  const applyBlankScreen = useCallback((duration = 2000, reason = 'screenshot') => {
    console.log(`[ExamSecurityMode] Applying blank screen protection for reason: ${reason}`);
    
    // Send security event to server
    sendSecurityEvent('SCREENSHOT_ATTEMPT', { reason, timestamp: new Date().toISOString() });
    
    // Create or get the blank screen overlay
    let blankOverlay = document.getElementById('exam-blank-screen-overlay');
    if (!blankOverlay) {
      blankOverlay = document.createElement('div');
      blankOverlay.id = 'exam-blank-screen-overlay';
      blankOverlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background: white;
        z-index: 999999;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: Arial, sans-serif;
        font-size: 24px;
        color: #666;
        user-select: none;
        pointer-events: none;
      `;
      document.body.appendChild(blankOverlay);
    }
    
    // Show blank screen immediately
    blankOverlay.style.display = 'flex';
    blankOverlay.innerHTML = `
      <div style="text-align: center;">
        <div style="font-size: 48px; margin-bottom: 20px;">🛡️</div>
        <div>Content Protected</div>
        <div style="font-size: 16px; margin-top: 10px;">Screenshot prevention active</div>
      </div>
    `;
    
    // Hide the actual content completely
    const contentElement = document.querySelector('.exam-security-mode');
    if (contentElement) {
      contentElement.style.visibility = 'hidden';
      contentElement.style.opacity = '0';
    }
    
    // Remove blank screen after specified duration
    setTimeout(() => {
      if (blankOverlay) {
        blankOverlay.style.display = 'none';
      }
      if (contentElement) {
        contentElement.style.visibility = 'visible';
        contentElement.style.opacity = '1';
      }
    }, duration);
    
    // Show notification
    enqueueSnackbar('🚫 SCREENSHOT BLOCKED! Content protected with blank screen.', {
      variant: 'error',
      anchorOrigin: {
        vertical: 'top',
        horizontal: 'center',
      },
      autoHideDuration: 3000
    });
  }, [enqueueSnackbar, sendSecurityEvent]);

  // Enhanced blur effect function (kept for other security purposes)
  const applyBlurEffect = useCallback((intensity = 100, reason = 'security') => {
    console.log(`[ExamSecurityMode] Applying blur effect with intensity ${intensity} for reason: ${reason}`);
    
    // Send security event to server
    sendSecurityEvent('SECURITY_VIOLATION', { 
      reason, 
      intensity, 
      timestamp: new Date().toISOString() 
    });
    
    setIsBlurred(true);
    setBlurIntensity(intensity);
    
    // Apply blur to the main content
    const contentElement = document.querySelector('.exam-security-mode');
    if (contentElement) {
      contentElement.style.filter = `blur(${intensity}px) brightness(0.7)`;
      contentElement.style.transition = 'filter 0.3s ease-in-out';
      contentElement.style.pointerEvents = 'none';
    }
    
    // Show overlay message based on reason
    const overlayMessage = reason === 'focus' 
      ? 'Please return to the exam tab to continue' 
      : 'Security protection active - blur applied';
      
    enqueueSnackbar(overlayMessage, {
      variant: 'warning',
      anchorOrigin: {
        vertical: 'top',
        horizontal: 'center',
      },
      autoHideDuration: 3000
    });
  }, [enqueueSnackbar, sendSecurityEvent]);

  // Remove blur effect function
  const removeBlurEffect = useCallback((reason = 'security') => {
    console.log(`[ExamSecurityMode] Removing blur effect for reason: ${reason}`);
    setIsBlurred(false);
    
    // Remove blur from the main content
    const contentElement = document.querySelector('.exam-security-mode');
    if (contentElement) {
      contentElement.style.filter = 'none';
      contentElement.style.pointerEvents = 'auto';
    }
    
    if (reason === 'focus') {
      enqueueSnackbar('Welcome back to the exam', {
        variant: 'success',
        anchorOrigin: {
          vertical: 'top',
          horizontal: 'center',
        },
        autoHideDuration: 2000
      });
    }
  }, [enqueueSnackbar]);

  // Function to exit full-screen mode with robust error handling
  const exitFullScreen = useCallback(async () => {
    // Don't attempt if not in full-screen mode
    if (!checkFullScreenState()) {
      return;
    }
    
    try {
      console.log('[ExamSecurityMode] Exiting full-screen mode');
      
      if (document.exitFullscreen) {
        await document.exitFullscreen().catch(err => {
          console.warn('[ExamSecurityMode] Standard exit fullscreen error:', err);
        });
      } else if (document.mozCancelFullScreen) {
        await document.mozCancelFullScreen();
      } else if (document.webkitExitFullscreen) {
        await document.webkitExitFullscreen();
      } else if (document.msExitFullscreen) {
        await document.msExitFullscreen();
      }
      
      // Add a delay to allow the browser to process the exit request
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // Verify exit was successful
      const isStillFullscreen = !!(
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.mozFullScreenElement ||
        document.msFullscreenElement
      );
      
      // If still in fullscreen, try an alternative approach
      if (isStillFullscreen) {
        console.log('[ExamSecurityMode] First exit attempt failed, trying fallback...');
        
        // Force the body element to lose focus which can help exit fullscreen in some browsers
        if (document.body) {
          document.body.blur();
        }
        
        // Try again with direct approach
        if (document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        } else if (document.mozCancelFullScreen) {
          document.mozCancelFullScreen();
        } else if (document.msExitFullscreen) {
          document.msExitFullscreen();
        }
        
        // Final verification after a short delay
        await new Promise(resolve => setTimeout(resolve, 300));
      }
      
      // Update internal state
      checkFullScreenState();
      
    } catch (error) {
      console.error('[ExamSecurityMode] Failed to exit full-screen:', error);
    }
  }, [checkFullScreenState]);

  // Update internal state when external examSubmitted prop changes
  useEffect(() => {
    if (examSubmitted) {
      console.log('[ExamSecurityMode] Exam submitted status received from parent');
      setIsExamSubmitted(true);
      window.examSubmittedFlag = true;
      
      // Force exit fullscreen when exam is submitted
      if (checkFullScreenState()) {
        exitFullScreen();
      }
    }
  }, [examSubmitted, checkFullScreenState, exitFullScreen]);

  // Function to enter full-screen mode
  const enterFullScreen = useCallback(async () => {
    // Don't attempt if already in full-screen mode or if exam is submitted
    if (checkFullScreenState() || isExamSubmitted || window.examSubmittedFlag) {
      return;
    }
    
    try {
      console.log('[ExamSecurityMode] Requesting full-screen mode');
      const element = document.documentElement;
      
      // Try all possible browser-specific methods
      if (element.requestFullscreen) {
        await element.requestFullscreen().catch(err => {
          console.error('[ExamSecurityMode] Standard requestFullscreen error:', err);
          throw err;
        });
      } else if (element.mozRequestFullScreen) { // Firefox
        await element.mozRequestFullScreen();
      } else if (element.webkitRequestFullscreen) { // Chrome, Safari
        await element.webkitRequestFullscreen();
      } else if (element.msRequestFullscreen) { // IE/Edge
        await element.msRequestFullscreen();
      } else {
        // No fullscreen API available
        console.warn('[ExamSecurityMode] No fullscreen API available in this browser');
        setFullScreenError(true);
        throw new Error('Fullscreen API not available');
      }
      
      // Update state after a short delay to ensure browser has processed the request
      setTimeout(() => {
        const success = checkFullScreenState();
        if (!success) {
          console.warn('[ExamSecurityMode] Failed to enter fullscreen mode, browser did not update state');
          setRetryCount(prev => prev + 1);
          if (retryCount >= 2) {
            setFullScreenError(true);
            // Show fullscreen request dialog after failed attempts
            setShowFullscreenDialog(true);
          }
        } else {
          setFullScreenError(false);
          setRetryCount(0);
          setShowFullscreenDialog(false);
        }
      }, 300);
      
    } catch (error) {
      console.error('[ExamSecurityMode] Failed to enter full-screen:', error);
      setRetryCount(prev => prev + 1);
      
      if (retryCount >= 1) {
        setFullScreenError(true);
        // Show fullscreen request dialog after failed attempts
        setShowFullscreenDialog(true);
        
        enqueueSnackbar('Please click the "Enter Full-screen" button to start the exam', { 
          variant: 'info',
          anchorOrigin: {
            vertical: 'top',
            horizontal: 'center',
          },
          autoHideDuration: 5000
        });
      }
    }
  }, [checkFullScreenState, enqueueSnackbar, isExamSubmitted, retryCount]);

  // Function to manually trigger fullscreen from user interaction
  const handleManualFullScreen = useCallback(() => {
    console.log('[ExamSecurityMode] Manual fullscreen request from user interaction');
    setFullScreenError(false);
    
    try {
      const element = document.documentElement;
      
      // Since this is triggered by a user action, it should work
      if (element.requestFullscreen) {
        element.requestFullscreen().catch(err => {
          console.error('[ExamSecurityMode] Manual fullscreen request failed:', err);
          setFullScreenError(true);
        });
      } else if (element.mozRequestFullScreen) {
        element.mozRequestFullScreen();
      } else if (element.webkitRequestFullscreen) {
        element.webkitRequestFullscreen();
      } else if (element.msRequestFullscreen) {
        element.msRequestFullscreen();
      }
      
      // Check after a short delay
      setTimeout(() => {
        const isCurrentlyFullScreen = checkFullScreenState();
        if (isCurrentlyFullScreen) {
          setShowFullscreenDialog(false);
        } else {
          // If still failed, show a helpful message about browser settings
          enqueueSnackbar('Please check your browser settings to allow fullscreen', {
            variant: 'warning',
            anchorOrigin: {
              vertical: 'top',
              horizontal: 'center',
            },
            autoHideDuration: 8000
          });
        }
      }, 500);
    } catch (error) {
      console.error('[ExamSecurityMode] Manual fullscreen error:', error);
      setFullScreenError(true);
    }
  }, [checkFullScreenState, enqueueSnackbar]);

  // Handle proceeding without fullscreen
  const handleProceedWithoutFullscreen = useCallback(() => {
    console.log('[ExamSecurityMode] User chose to proceed without fullscreen');
    setShowFullscreenDialog(false);
    setFullScreenError(true);
    
    enqueueSnackbar('Continuing exam without fullscreen mode', {
      variant: 'info',
      anchorOrigin: {
        vertical: 'top',
        horizontal: 'center',
      },
      autoHideDuration: 3000
    });
  }, [enqueueSnackbar]);

  // ULTRA-AGGRESSIVE Screenshot Detection and Blocking System
  const handleKeyDown = useCallback((event) => {
    if (!isActive || isAdmin || isExamSubmitted) return;

    // Comprehensive logging for debugging
    console.log('[ExamSecurityMode] Key pressed:', {
      key: event.key,
      keyCode: event.keyCode,
      which: event.which,
      code: event.code,
      location: event.location,
      ctrlKey: event.ctrlKey,
      altKey: event.altKey,
      shiftKey: event.shiftKey,
      metaKey: event.metaKey,
      timeStamp: event.timeStamp
    });

    // LAYER 1: DIRECT SCREENSHOT KEY COMBINATIONS
    const isDirectScreenshot = (
      // Standard PrintScreen variants
      event.key === 'PrintScreen' ||
      event.code === 'PrintScreen' ||
      event.keyCode === 44 ||
      event.keyCode === 42 ||
      
      // Windows Screenshot shortcuts
      (event.ctrlKey && event.shiftKey && event.key === 'S') || // Chrome screenshot
      (event.ctrlKey && event.key === 'PrintScreen') ||
      (event.altKey && event.key === 'PrintScreen') ||
      (event.shiftKey && event.key === 'PrintScreen') ||
      (event.metaKey && event.key === 'PrintScreen') ||
      
      // Windows Snipping Tool
      (event.metaKey && event.shiftKey && event.key === 'S') ||
      (event.metaKey && event.shiftKey && event.code === 'KeyS') ||
      
      // Windows Game Bar
      (event.metaKey && event.key === 'g') ||
      (event.metaKey && event.key === 'G') ||
      
      // Mac screenshot combinations
      (event.metaKey && event.shiftKey && event.key === '3') ||
      (event.metaKey && event.shiftKey && event.key === '4') ||
      (event.metaKey && event.shiftKey && event.key === '5') ||
      (event.metaKey && event.shiftKey && event.key === '6') ||
      (event.metaKey && event.ctrlKey && event.shiftKey && event.key === '3') ||
      (event.metaKey && event.ctrlKey && event.shiftKey && event.key === '4') ||
      
      // Additional Windows shortcuts
      (event.altKey && event.key === 'Tab') || // Alt+Tab (task switcher)
      (event.ctrlKey && event.altKey && event.key === 'Tab') ||
      (event.metaKey && event.key === 'Tab') ||
      (event.metaKey && event.shiftKey && event.key === 'Tab')
    );

    // LAYER 2: FUNCTION KEY DETECTION (Fn combinations) - ENHANCED
    const isFunctionKeyCombo = (
      // F-keys that might be used with Fn for screenshot
      (event.key && event.key.startsWith('F') && event.key.length <= 3) ||
      (event.keyCode >= 112 && event.keyCode <= 135) || // F1-F24
      
      // Navigation keys (often used in Fn combinations)
      event.key === 'Insert' ||
      event.key === 'Home' ||
      event.key === 'End' ||
      event.key === 'PageUp' ||
      event.key === 'PageDown' ||
      event.key === 'Delete' ||
      
      // Keys that return keyCode 0 (common with Fn combinations)
      event.keyCode === 0 ||
      
      // Unidentified keys (often Fn combinations)
      event.key === 'Unidentified' ||
      event.key === '' ||
      
      // Special hardware keys
      (event.keyCode >= 166 && event.keyCode <= 183) ||
      (event.keyCode >= 229 && event.keyCode <= 255) ||
      
      // Volume and media keys (potential Fn redirects)
      event.key === 'AudioVolumeUp' ||
      event.key === 'AudioVolumeDown' ||
      event.key === 'AudioVolumeMute' ||
      event.key === 'MediaPlayPause' ||
      event.key === 'MediaStop' ||
      event.key === 'MediaTrackNext' ||
      event.key === 'MediaTrackPrevious' ||
      
      // Power and system keys
      event.key === 'Power' ||
      event.key === 'Sleep' ||
      event.key === 'WakeUp'
    );

    // LAYER 3: BROWSER-SPECIFIC DETECTION - ENHANCED
    const isBrowserSpecificScreenshot = (
      // Chrome: Ctrl+Shift+I (DevTools with screenshot)
      (event.ctrlKey && event.shiftKey && (event.key === 'I' || event.key === 'i')) ||
      (event.ctrlKey && event.shiftKey && (event.key === 'J' || event.key === 'j')) ||
      (event.ctrlKey && event.shiftKey && (event.key === 'C' || event.key === 'c')) ||
      
      // F12 DevTools
      event.key === 'F12' ||
      event.keyCode === 123 ||
      
      // Browser refresh (often used to bypass security)
      event.key === 'F5' ||
      (event.ctrlKey && (event.key === 'R' || event.key === 'r')) ||
      (event.ctrlKey && event.shiftKey && (event.key === 'R' || event.key === 'r')) ||
      
      // View source
      (event.ctrlKey && (event.key === 'U' || event.key === 'u')) ||
      
      // Save page
      (event.ctrlKey && (event.key === 'S' || event.key === 's')) ||
      
      // Print
      (event.ctrlKey && (event.key === 'P' || event.key === 'p')) ||
      
      // Find (can be used to access dev tools)
      (event.ctrlKey && (event.key === 'F' || event.key === 'f')) ||
      
      // History
      (event.ctrlKey && (event.key === 'H' || event.key === 'h')) ||
      
      // Extensions shortcut
      (event.ctrlKey && event.shiftKey && (event.key === 'E' || event.key === 'e'))
    );

    // LAYER 4: SYSTEM-LEVEL DETECTION - ENHANCED
    const isSystemLevelCapture = (
      // Windows key combinations
      event.metaKey || // Any Windows key combination
      
      // Alt+F4 (close window)
      (event.altKey && event.key === 'F4') ||
      
      // Ctrl+Alt+Del simulation attempts
      (event.ctrlKey && event.altKey && event.key === 'Delete') ||
      
      // System shortcuts that might be used maliciously
      (event.ctrlKey && event.shiftKey && event.key === 'Escape') ||
      
      // Task manager
      (event.ctrlKey && event.shiftKey && event.key === 'Escape') ||
      
      // Windows Run dialog
      (event.metaKey && (event.key === 'R' || event.key === 'r'))
    );
    
    // LAYER 5: NEW TAB AND WINDOW DETECTION - NEW
    const isNewTabAttempt = (
      // Common new tab shortcuts
      (event.ctrlKey && event.key === 't') ||
      (event.ctrlKey && event.key === 'T') ||
      (event.ctrlKey && event.shiftKey && event.key === 't') ||
      (event.ctrlKey && event.shiftKey && event.key === 'T') ||
      
      // New window shortcuts
      (event.ctrlKey && event.key === 'n') ||
      (event.ctrlKey && event.key === 'N') ||
      (event.shiftKey && event.ctrlKey && event.key === 'n') ||
      (event.shiftKey && event.ctrlKey && event.key === 'N') ||
      
      // Private/Incognito window shortcuts
      (event.ctrlKey && event.shiftKey && event.key === 'p') ||
      (event.ctrlKey && event.shiftKey && event.key === 'P') ||
      (event.ctrlKey && event.shiftKey && event.key === 'n') ||
      (event.ctrlKey && event.shiftKey && event.key === 'N')
    );

    // LAYER 6: SUSPICIOUS KEY COMBINATIONS - NEW
    const isSuspiciousKeyCombination = (
      // Browser bookmarks
      (event.ctrlKey && event.key === 'd') ||
      (event.ctrlKey && event.key === 'D') ||
      
      // Browser downloads
      (event.ctrlKey && event.key === 'j') ||
      (event.ctrlKey && event.key === 'J') ||
      
      // Address bar focus
      (event.ctrlKey && event.key === 'l') ||
      (event.ctrlKey && event.key === 'L') ||
      event.key === 'F6' ||
      (event.altKey && event.key === 'd') ||
      
      // Reopening closed tabs
      (event.ctrlKey && event.shiftKey && event.key === 't') ||
      (event.ctrlKey && event.shiftKey && event.key === 'T') ||
      
      // Zoom controls (can be used to take screenshots of smaller areas)
      (event.ctrlKey && event.key === '+') ||
      (event.ctrlKey && event.key === '-') ||
      (event.ctrlKey && event.key === '=') ||
      (event.ctrlKey && event.key === '0')
    );

    // LAYER 7: ADVANCED PATTERN DETECTION
    const now = Date.now();
    if (!window.keyPressHistory) window.keyPressHistory = [];
    
    // Track key press timing
    window.keyPressHistory.push({
      key: event.key,
      timestamp: now,
      keyCode: event.keyCode
    });
    
    // Keep only last 10 key presses
    if (window.keyPressHistory.length > 10) {
      window.keyPressHistory = window.keyPressHistory.slice(-10);
    }
    
    // Detect rapid key sequences (potential automation or panic)
    const recentKeys = window.keyPressHistory.filter(k => now - k.timestamp < 1000);
    const isRapidSequence = recentKeys.length >= 5;
    
    // Detect Fn+Key patterns (hardware specific)
    const isLikelyFnCombo = (
      (event.keyCode === 0 && event.key === 'Unidentified') ||
      (event.location === 0 && event.key.length === 1 && event.keyCode === 0)
    );
    
    // LAYER 8: KEYBOARD PATTERN ANALYSIS - NEW
    const detectSuspiciousKeyboardPattern = () => {
      if (window.keyPressHistory.length < 3) return false;
      
      // Check for repeated same key (might be automating)
      const lastThreeKeys = window.keyPressHistory.slice(-3);
      const allSameKey = lastThreeKeys.every(k => k.key === lastThreeKeys[0].key);
      
      // Check for extremely fast typing (bot-like)
      const lastFiveKeys = window.keyPressHistory.slice(-5);
      if (lastFiveKeys.length >= 5) {
        const timeSpan = lastFiveKeys[4].timestamp - lastFiveKeys[0].timestamp;
        const isAbnormallyFast = timeSpan < 200; // Less than 200ms for 5 keys
        if (isAbnormallyFast) return true;
      }
      
      return allSameKey;
    };

    // COMPREHENSIVE SECURITY VIOLATION DETECTION
    if (
      isDirectScreenshot || 
      isFunctionKeyCombo || 
      isBrowserSpecificScreenshot || 
      isSystemLevelCapture || 
      isRapidSequence || 
      isLikelyFnCombo ||
      isNewTabAttempt ||
      isSuspiciousKeyCombination ||
      detectSuspiciousKeyboardPattern()
    ) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      
      // Determine the violation type for reporting
      let violationType = 'UNKNOWN';
      if (isDirectScreenshot) violationType = 'DIRECT_SCREENSHOT';
      else if (isFunctionKeyCombo) violationType = 'FUNCTION_KEY';
      else if (isBrowserSpecificScreenshot) violationType = 'BROWSER_SPECIFIC';
      else if (isSystemLevelCapture) violationType = 'SYSTEM_LEVEL';
      else if (isNewTabAttempt) violationType = 'NEW_TAB_ATTEMPT';
      else if (isSuspiciousKeyCombination) violationType = 'SUSPICIOUS_KEY_COMBO';
      else if (isRapidSequence) violationType = 'RAPID_SEQUENCE';
      else if (detectSuspiciousKeyboardPattern()) violationType = 'SUSPICIOUS_PATTERN';
      else violationType = 'FN_COMBO';
      
      console.log('[ExamSecurityMode] SECURITY VIOLATION BLOCKED:', {
        type: violationType,
        key: event.key,
        keyCode: event.keyCode,
        modifiers: {
          ctrl: event.ctrlKey,
          alt: event.altKey,
          shift: event.shiftKey,
          meta: event.metaKey
        }
      });
      
      // Send security event to server
      sendSecurityEvent('KEYBOARD_SECURITY_VIOLATION', {
        violationType,
        key: event.key,
        keyCode: event.keyCode,
        ctrlKey: event.ctrlKey,
        altKey: event.altKey,
        shiftKey: event.shiftKey,
        metaKey: event.metaKey,
        timestamp: new Date().toISOString()
      });
      
      // Apply security measures based on violation type
      if (isDirectScreenshot || isSystemLevelCapture) {
        // Apply blank screen for direct screenshot attempts
        applyBlankScreen(4000, violationType);
        applyBlurEffect(70, violationType);
      } else if (isNewTabAttempt) {
        // Apply severe warning for new tab attempts
        applyBlurEffect(60, 'new-tab-attempt');
        enqueueSnackbar('🚫 NEW TAB ATTEMPT BLOCKED! Opening new tabs is prohibited during exam.', {
          variant: 'error',
          anchorOrigin: {
            vertical: 'top',
            horizontal: 'center',
          },
          autoHideDuration: 6000
        });
      } else {
        // Apply standard security measures for other violations
        applyBlurEffect(40, violationType);
      }
      
      // Show appropriate warning based on violation type
      let warningMessage = '🚫 This action is not allowed during the exam.';
      let severity = 'warning';
      
      if (isDirectScreenshot || isSystemLevelCapture) {
        warningMessage = '🚫 SCREENSHOT ATTEMPT BLOCKED! This action is strictly prohibited.';
        severity = 'error';
      } else if (isNewTabAttempt) {
        warningMessage = '🚫 NEW TAB ATTEMPT BLOCKED! Opening new tabs is prohibited.';
        severity = 'error';
      } else if (isSuspiciousKeyCombination) {
        warningMessage = '⚠️ Suspicious keyboard activity detected! This will be reported.';
        severity = 'warning';
      }
      
      enqueueSnackbar(warningMessage, {
        variant: severity,
        anchorOrigin: {
          vertical: 'top',
          horizontal: 'center',
        },
        autoHideDuration: 5000
      });
      
      // For severe violations, send an additional warning
      if (isDirectScreenshot || isSystemLevelCapture || isNewTabAttempt) {
        setTimeout(() => {
          enqueueSnackbar('⚠️ SEVERE SECURITY VIOLATION LOGGED! Repeated attempts may result in exam termination.', {
            variant: 'error',
            anchorOrigin: {
              vertical: 'bottom',
              horizontal: 'center',
            },
            autoHideDuration: 8000
          });
        }, 1000);
      }
      
      // Remove blur after appropriate time based on violation severity
      const blurDuration = isDirectScreenshot || isSystemLevelCapture || isNewTabAttempt ? 8000 : 5000;
      setTimeout(() => removeBlurEffect(violationType), blurDuration);
      
      return;
    }

    // Allow Escape key to exit full-screen - but mark it as authorized
    if (event.key === 'Escape') {
      // Mark that the Escape key was pressed - will be used in fullscreenchange handler
      window.lastKeyPressed = 'Escape';
      window.authorizedEscapeExit = true; // Add flag to indicate this is an authorized exit
      setEscapePressed(true); // Set state to track ESC press
      console.log('[ExamSecurityMode] Escape key detected - authorized fullscreen exit');
      
      // Reset the flag after a short delay to prevent stale state
      setTimeout(() => {
        setEscapePressed(false);
        window.authorizedEscapeExit = false;
      }, 1000);
      
      return;
    }

    // Prevent common shortcuts that could be used to cheat
    if (
      (event.ctrlKey && event.key === 'c') || // Copy
      (event.ctrlKey && event.key === 'x') || // Cut
      // Note: Paste blocking is now handled by comprehensive pasteBlocker
      (event.ctrlKey && event.shiftKey && event.key === 'i') || // Inspect
      event.key === 'F12'
    ) {
      event.preventDefault();
      console.log('[ExamSecurityMode] Security violation detected via keyboard');
      applyBlurEffect(15, 'violation');
      
      enqueueSnackbar('This action is not allowed during the exam', { 
        variant: 'warning',
        anchorOrigin: {
          vertical: 'top',
          horizontal: 'center',
        }
      });
      
      // Remove blur after 2 seconds
      setTimeout(() => removeBlurEffect('violation'), 2000);
    }

    // Track the last key pressed
    window.lastKeyPressed = event.key;
  }, [isActive, isAdmin, isExamSubmitted, enqueueSnackbar, applyBlurEffect, removeBlurEffect, applyBlankScreen, sendSecurityEvent]);

  // Enhanced clipboard monitoring for screenshot detection
  const monitorClipboard = useCallback(async () => {
    if (!isActive || isAdmin || isExamSubmitted) return;
    
    try {
      // Check if clipboard contains image data (screenshot detection)
      if (navigator.clipboard && navigator.clipboard.read) {
        const clipboardItems = await navigator.clipboard.read();
        
        for (const clipboardItem of clipboardItems) {
          for (const type of clipboardItem.types) {
            if (type.startsWith('image/')) {
              console.log('[ExamSecurityMode] Image detected in clipboard - potential screenshot');
              
              // Clear clipboard
              await navigator.clipboard.writeText('');
              
              // Apply severe blur
              applyBlurEffect(60, 'clipboard-screenshot');
              
              enqueueSnackbar('🚫 CLIPBOARD SCREENSHOT DETECTED! Content cleared for security.', {
                variant: 'error',
                anchorOrigin: {
                  vertical: 'center',
                  horizontal: 'center',
                },
                autoHideDuration: 10000
              });
              
              setTimeout(() => removeBlurEffect('clipboard-screenshot'), 8000);
              break;
            }
          }
        }
      }
    } catch (error) {
      // Clipboard access denied or not supported - this is actually good for security
      console.log('[ExamSecurityMode] Clipboard access restricted (good for security)');
    }
  }, [isActive, isAdmin, isExamSubmitted, applyBlurEffect, removeBlurEffect, enqueueSnackbar]);

  // Advanced mouse event blocking
  const handleMouseDown = useCallback((event) => {
    if (!isActive || isAdmin || isExamSubmitted) return;
    
    // Block middle mouse button (often used for quick actions)
    if (event.button === 1) {
      event.preventDefault();
      event.stopPropagation();
      
      sendSecurityEvent('MOUSE_VIOLATION', {
        type: 'MIDDLE_CLICK',
        timestamp: new Date().toISOString()
      });
      
      enqueueSnackbar('Middle mouse button is disabled during exam', {
        variant: 'warning',
        anchorOrigin: {
          vertical: 'top',
          horizontal: 'center',
        },
        autoHideDuration: 3000
      });
    }
    
    // Detect rapid clicking patterns (potential automation)
    const now = Date.now();
    if (!window.lastClickTime) window.lastClickTime = 0;
    if (!window.clickHistory) window.clickHistory = [];
    
    // Track click history for pattern analysis
    window.clickHistory.push({
      x: event.clientX,
      y: event.clientY,
      button: event.button,
      timestamp: now
    });
    
    // Keep only the last 10 clicks
    if (window.clickHistory.length > 10) {
      window.clickHistory = window.clickHistory.slice(-10);
    }
    
    // Check for suspicious rapid clicking
    if (now - window.lastClickTime < 100) { // Less than 100ms between clicks
      event.preventDefault();
      applyBlurEffect(20, 'rapid-clicking');
      
      sendSecurityEvent('MOUSE_VIOLATION', {
        type: 'RAPID_CLICKING',
        interval: now - window.lastClickTime,
        timestamp: new Date().toISOString()
      });
      
      enqueueSnackbar('⚠️ Suspicious clicking pattern detected', {
        variant: 'warning',
        anchorOrigin: {
          vertical: 'top',
          horizontal: 'center',
        },
        autoHideDuration: 5000
      });
      
      setTimeout(() => removeBlurEffect('rapid-clicking'), 3000);
    }
    
    // Check for perfect precision clicking (bot-like behavior)
    if (window.clickHistory.length >= 3) {
      const lastThreeClicks = window.clickHistory.slice(-3);
      
      // Check if clicks are exactly the same position (impossible for humans)
      const samePosition = lastThreeClicks.every(click => 
        click.x === lastThreeClicks[0].x && click.y === lastThreeClicks[0].y
      );
      
      if (samePosition) {
        event.preventDefault();
        applyBlurEffect(40, 'bot-clicking');
        
        sendSecurityEvent('MOUSE_VIOLATION', {
          type: 'BOT_CLICKING',
          pattern: 'EXACT_SAME_POSITION',
          position: { x: lastThreeClicks[0].x, y: lastThreeClicks[0].y },
          timestamp: new Date().toISOString()
        });
        
        enqueueSnackbar('🚫 Automated clicking detected! This activity will be reported.', {
          variant: 'error',
          anchorOrigin: {
            vertical: 'top',
            horizontal: 'center',
          },
          autoHideDuration: 6000
        });
        
        setTimeout(() => removeBlurEffect('bot-clicking'), 4000);
      }
      
      // Check for perfectly timed clicks (suspicious automation)
      const timeDiffs = [];
      for (let i = 1; i < lastThreeClicks.length; i++) {
        timeDiffs.push(lastThreeClicks[i].timestamp - lastThreeClicks[i-1].timestamp);
      }
      
      // Check if time differences are too similar (bot-like precision)
      if (timeDiffs.length >= 2 && Math.abs(timeDiffs[0] - timeDiffs[1]) < 5) { // Within 5ms precision
        event.preventDefault();
        applyBlurEffect(30, 'automated-clicking');
        
        sendSecurityEvent('MOUSE_VIOLATION', {
          type: 'AUTOMATED_CLICKING',
          pattern: 'PRECISE_TIMING',
          timeDiffs: timeDiffs,
          timestamp: new Date().toISOString()
        });
        
        enqueueSnackbar('⚠️ Suspicious click pattern detected. Please click naturally.', {
          variant: 'warning',
          anchorOrigin: {
            vertical: 'top',
            horizontal: 'center',
          },
          autoHideDuration: 5000
        });
        
        setTimeout(() => removeBlurEffect('automated-clicking'), 3500);
      }
    }
    
    window.lastClickTime = now;
  }, [isActive, isAdmin, isExamSubmitted, enqueueSnackbar, applyBlurEffect, removeBlurEffect, sendSecurityEvent]);

  // Track mouse movement for suspicious patterns
  const handleMouseMove = useCallback((event) => {
    if (!isActive || isAdmin || isExamSubmitted) return;
    
    const now = Date.now();
    if (!window.mouseMoveHistory) window.mouseMoveHistory = [];
    
    // Only record every 100ms to avoid excessive data
    if (!window.lastMouseMoveTime || now - window.lastMouseMoveTime > 100) {
      window.mouseMoveHistory.push({
        x: event.clientX,
        y: event.clientY,
        timestamp: now
      });
      
      // Keep only the last 20 moves
      if (window.mouseMoveHistory.length > 20) {
        window.mouseMoveHistory = window.mouseMoveHistory.slice(-20);
      }
      
      window.lastMouseMoveTime = now;
    }
    
    // Analyze movement patterns (executed at lower frequency)
    if (!window.lastMouseAnalysisTime || now - window.lastMouseAnalysisTime > 2000) {
      window.lastMouseAnalysisTime = now;
      
      // Skip if not enough data
      if (window.mouseMoveHistory.length < 10) return;
      
      const moves = window.mouseMoveHistory;
      
      // Check for perfectly straight lines (bot-like movement)
      let perfectlyLinear = true;
      if (moves.length >= 6) {
        const recentMoves = moves.slice(-6);
        
        // Calculate slopes between consecutive points
        const slopes = [];
        for (let i = 1; i < recentMoves.length; i++) {
          const dx = recentMoves[i].x - recentMoves[i-1].x;
          const dy = recentMoves[i].y - recentMoves[i-1].y;
          
          // Avoid division by zero
          if (dx !== 0) {
            slopes.push(dy / dx);
          } else if (dy !== 0) {
            slopes.push(Infinity * Math.sign(dy));
          } else {
            slopes.push(0); // Both dx and dy are 0 (no movement)
          }
        }
        
        // Check if all slopes are very similar (nearly perfect line)
        for (let i = 1; i < slopes.length; i++) {
          if (slopes[i] !== Infinity && slopes[i-1] !== Infinity) {
            if (Math.abs(slopes[i] - slopes[i-1]) > 0.01) {
              perfectlyLinear = false;
              break;
            }
          } else if (slopes[i] !== slopes[i-1]) {
            perfectlyLinear = false;
            break;
          }
        }
        
        // Check for perfectly equidistant movements (bot-like)
        const distances = [];
        for (let i = 1; i < recentMoves.length; i++) {
          const dx = recentMoves[i].x - recentMoves[i-1].x;
          const dy = recentMoves[i].y - recentMoves[i-1].y;
          distances.push(Math.sqrt(dx*dx + dy*dy));
        }
        
        let perfectlyEquidistant = true;
        for (let i = 1; i < distances.length; i++) {
          if (Math.abs(distances[i] - distances[i-1]) > 0.5) {
            perfectlyEquidistant = false;
            break;
          }
        }
        
        if ((perfectlyLinear && distances[0] > 5) || perfectlyEquidistant) {
          console.log('[ExamSecurityMode] Suspicious mouse movement detected: too perfect');
          
          sendSecurityEvent('MOUSE_VIOLATION', {
            type: 'SUSPICIOUS_MOVEMENT',
            pattern: perfectlyLinear ? 'PERFECTLY_LINEAR' : 'PERFECTLY_EQUIDISTANT',
            timestamp: new Date().toISOString()
          });
          
          applyBlurEffect(15, 'suspicious-movement');
          
          enqueueSnackbar('⚠️ Unusual mouse movement detected. Please move naturally.', {
            variant: 'warning',
            anchorOrigin: {
              vertical: 'top',
              horizontal: 'center',
            },
            autoHideDuration: 4000
          });
          
          setTimeout(() => removeBlurEffect('suspicious-movement'), 2000);
        }
      }
    }
  }, [isActive, isAdmin, isExamSubmitted, applyBlurEffect, removeBlurEffect, enqueueSnackbar, sendSecurityEvent]);

  // Block text selection and drag operations
  const handleSelectStart = useCallback((event) => {
    if (!isActive || isAdmin || isExamSubmitted) return;
    
    // Allow text selection only in input fields and textareas
    const target = event.target;
    const isInputField = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || 
                        target.contentEditable === 'true' || target.isContentEditable;
    
    if (!isInputField) {
      event.preventDefault();
    }
  }, [isActive, isAdmin, isExamSubmitted]);

  // Mobile screenshot detection (volume button combinations)
  const handleTouchStart = useCallback((event) => {
    if (!isActive || isAdmin || isExamSubmitted) return;
    
    // Detect potential screenshot gestures on mobile
    if (event.touches.length >= 3) {
      console.log('[ExamSecurityMode] Multi-touch detected - potential screenshot gesture');
      
      applyBlurEffect(30, 'mobile-screenshot');
      
      enqueueSnackbar('🚫 Multi-touch gestures blocked during exam', {
        variant: 'error',
        anchorOrigin: {
          vertical: 'top',
          horizontal: 'center',
        },
        autoHideDuration: 5000
      });
      
      setTimeout(() => removeBlurEffect('mobile-screenshot'), 4000);
    }
  }, [isActive, isAdmin, isExamSubmitted, applyBlurEffect, removeBlurEffect, enqueueSnackbar]);

  // Prevent drag and drop operations
  const handleDragStart = useCallback((event) => {
    if (!isActive || isAdmin || isExamSubmitted) return;
    
    event.preventDefault();
    event.stopPropagation();
    
    enqueueSnackbar('Drag and drop is disabled during exam', {
      variant: 'warning',
      anchorOrigin: {
        vertical: 'top',
        horizontal: 'center',
      },
      autoHideDuration: 3000
    });
  }, [isActive, isAdmin, isExamSubmitted, enqueueSnackbar]);

  // Enhanced context menu blocking (right-click)
  const handleContextMenu = useCallback((event) => {
    if (!isActive || isAdmin || isExamSubmitted) return;
    
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    
    console.log('[ExamSecurityMode] Context menu attempt blocked');
    
    // Apply blur effect for right-click attempts
    applyBlurEffect(15, 'context-menu');
    
    enqueueSnackbar('🚫 Right-click is strictly disabled during the exam', { 
      variant: 'warning',
      anchorOrigin: {
        vertical: 'top',
        horizontal: 'center',
      },
      autoHideDuration: 4000
    });
    
    // Remove blur after 3 seconds
    setTimeout(() => removeBlurEffect('context-menu'), 3000);
  }, [isActive, isAdmin, isExamSubmitted, enqueueSnackbar, applyBlurEffect, removeBlurEffect]);

  // Handle full-screen change event
  const handleFullScreenChange = useCallback(() => {
    const isCurrentlyFullScreen = checkFullScreenState();
    console.log('[ExamSecurityMode] Full-screen state changed:', isCurrentlyFullScreen ? 'entered' : 'exited');
    
    // If exiting fullscreen and security is active, handle it
    if (!isCurrentlyFullScreen && isActive && !isAdmin && !isExamSubmitted) {
      // If auto-exit flag is set, this is an intentional exit (e.g. for answer submission)
      if (window.autoExitFullScreenTriggered) {
        console.log('[ExamSecurityMode] Auto-exit detected, allowing fullscreen exit');
        window.autoExitFullScreenTriggered = false;
        return;
      }
      
      // If exam is submitted, allow exit
      if (window.examSubmittedFlag) {
        console.log('[ExamSecurityMode] Allowing fullscreen exit due to submission');
        return;
      }
      
      // If ESC key was pressed (authorized exit), allow it without security violation
      if (window.authorizedEscapeExit || escapePressed) {
        console.log('[ExamSecurityMode] Authorized ESC exit detected, allowing fullscreen exit');
        window.authorizedEscapeExit = false; // Reset the flag
        setEscapePressed(false); // Reset the state
        return;
      }
      
      // Otherwise, this is an unauthorized exit
      console.log('[ExamSecurityMode] Unauthorized fullscreen exit detected');
      
      // Send security event to server
      sendSecurityEvent('FULLSCREEN_EXIT', {
        timestamp: new Date().toISOString(),
        automatic: false
      });
      
      // Apply blur effect
      applyBlurEffect(20, 'fullscreen-exit');
      
      // Show warning
      enqueueSnackbar('⚠️ Full-screen mode exited! Please return to full-screen mode to continue the exam.', {
        variant: 'warning',
        anchorOrigin: {
          vertical: 'top',
          horizontal: 'center',
        },
        autoHideDuration: 5000
      });
      
      // Attempt to re-enter full-screen after a short delay
      setTimeout(() => {
        if (isActive && !isAdmin && !isExamSubmitted && !checkFullScreenState()) {
          // Try to re-enter full-screen
          const element = document.documentElement;
          if (element.requestFullscreen) {
            element.requestFullscreen().catch(err => console.error('Error re-entering fullscreen:', err));
          } else if (element.mozRequestFullScreen) {
            element.mozRequestFullScreen();
          } else if (element.webkitRequestFullscreen) {
            element.webkitRequestFullscreen();
          } else if (element.msRequestFullscreen) {
            element.msRequestFullscreen();
          }
        }
        
        // Remove blur effect after a delay
        setTimeout(() => removeBlurEffect('fullscreen-exit'), 2000);
      }, 3000);
      
      // If onExit callback is provided, call it (this will trigger exam submission)
      if (fullScreenError && typeof onExit === 'function') {
        console.log('[ExamSecurityMode] Calling onExit due to fullscreen error');
        onExit();
      }
    }
  }, [isActive, isAdmin, isExamSubmitted, escapePressed, checkFullScreenState, enqueueSnackbar, onExit, fullScreenError, applyBlurEffect, removeBlurEffect, sendSecurityEvent]);

  // Set up event listeners when component mounts or security mode activates
  useEffect(() => {
    // Don't do anything if security mode is disabled, user is admin, or exam is submitted
    if (!isActive || isAdmin || isExamSubmitted || window.examSubmittedFlag) {
      // Ensure we're out of fullscreen mode if needed
      if (checkFullScreenState()) {
        exitFullScreen();
      }
      // Remove any existing blur effects
      removeBlurEffect('cleanup');
      return;
    }

    console.log('[ExamSecurityMode] Setting up security mode event listeners');
    
    // Connect to test socket server for security event monitoring
    if (!testSocketManager.isConnected()) {
      console.log('[ExamSecurityMode] Connecting to test socket server');
      testSocketManager.connect();
    }
    
    // Send activation event to test server
    testSocketManager.sendEvent({
      type: 'SECURITY_MODE_ACTIVATED',
      examId: examId,
      component: 'ExamSecurityMode',
      timestamp: new Date().toISOString()
    });
    
    // Activate comprehensive paste blocking
    console.log('[ExamSecurityMode] Activating paste blocker');
    pasteBlocker.activate();
    
    // Window focus/blur handlers for tab switching detection
    const handleWindowFocus = () => {
      console.log('[ExamSecurityMode] Window gained focus');
      removeBlurEffect('focus');
    };
    
    const handleWindowBlur = () => {
      console.log('[ExamSecurityMode] Window lost focus - applying blur effect');
      applyBlurEffect(15, 'focus');
    };
    
    // Visibility change handler for additional tab switching detection
    const handleVisibilityChange = () => {
      if (document.hidden) {
        console.log('[ExamSecurityMode] Page became hidden - applying blur effect');
        
        // Record when the page became hidden
        window.tabHiddenTime = Date.now();
        
        // Apply blur effect
        applyBlurEffect(18, 'visibility');
        
        // Send security event
        sendSecurityEvent('TAB_SWITCH', {
          action: 'TAB_HIDDEN',
          timestamp: new Date().toISOString()
        });
        
        // Warn user immediately
        enqueueSnackbar('⚠️ Leaving the exam tab is prohibited! Return immediately.', {
          variant: 'error',
          anchorOrigin: {
            vertical: 'top',
            horizontal: 'center',
          },
          autoHideDuration: 5000
        });
        
        // Set a timer to check if tab remains hidden too long
        window.tabHiddenTimer = setTimeout(() => {
          if (document.hidden && window.tabHiddenTime) {
            const hiddenDuration = Date.now() - window.tabHiddenTime;
            
            // If tab has been hidden for more than 5 seconds, take more severe action
            if (hiddenDuration > 5000) {
              console.log('[ExamSecurityMode] Tab hidden for extended period:', hiddenDuration);
              
              // Send severe violation event
              sendSecurityEvent('SEVERE_TAB_VIOLATION', {
                action: 'EXTENDED_HIDDEN',
                duration: hiddenDuration,
                timestamp: new Date().toISOString()
              });
              
              // Show severe warning when they return
              window.severeTabViolation = true;
            }
          }
        }, 5000);
        
      } else {
        console.log('[ExamSecurityMode] Page became visible - removing blur effect');
        
        // Calculate how long the tab was hidden
        let hiddenDuration = 0;
        if (window.tabHiddenTime) {
          hiddenDuration = Date.now() - window.tabHiddenTime;
          window.tabHiddenTime = null;
        }
        
        // Clear the tab hidden timer
        if (window.tabHiddenTimer) {
          clearTimeout(window.tabHiddenTimer);
          window.tabHiddenTimer = null;
        }
        
        // Remove blur effect
        removeBlurEffect('visibility');
        
        // Send tab return event
        sendSecurityEvent('TAB_SWITCH', {
          action: 'TAB_VISIBLE',
          hiddenDuration,
          timestamp: new Date().toISOString()
        });
        
        // Show appropriate message based on how long they were gone
        if (window.severeTabViolation) {
          window.severeTabViolation = false;
          
          // Severe warning for extended absence
          enqueueSnackbar('🚫 SEVERE SECURITY VIOLATION! Extended absence from exam tab has been recorded.', {
            variant: 'error',
            anchorOrigin: {
              vertical: 'center',
              horizontal: 'center',
            },
            autoHideDuration: 10000
          });
          
          // Apply more intense blur effect to emphasize the violation
          applyBlurEffect(40, 'extended-absence');
          setTimeout(() => removeBlurEffect('extended-absence'), 6000);
          
        } else if (hiddenDuration > 2000) {
          // Standard warning for shorter absence
          enqueueSnackbar('⚠️ Tab switching detected! This activity has been logged.', {
            variant: 'warning',
            anchorOrigin: {
              vertical: 'top',
              horizontal: 'center',
            },
            autoHideDuration: 4000
          });
        } else {
          // Brief acknowledgment for quick return
          enqueueSnackbar('Welcome back to the exam', {
            variant: 'success',
            anchorOrigin: {
              vertical: 'top',
              horizontal: 'center',
            },
            autoHideDuration: 2000
          });
        }
      }
    };
    
    // DevTools detection handler
    const handleDevToolsDetection = () => {
      if (!isActive || isAdmin || isExamSubmitted) return;
      
      console.log('[ExamSecurityMode] DevTools detected!');
      
      // Send security event to server
      sendSecurityEvent('DEVTOOLS_DETECTED', {
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent
      });
      
      // Apply blur for security
      applyBlurEffect(20, 'devtools');
      
      // Show warning
      enqueueSnackbar('⚠️ Developer Tools detected! This activity will be reported.', {
        variant: 'error',
        anchorOrigin: {
          vertical: 'top',
          horizontal: 'center',
        },
        autoHideDuration: 8000
      });
      
      // Remove blur after a delay
      setTimeout(() => removeBlurEffect('devtools'), 5000);
    };
    
    // Enhanced DevTools detection using window resize
    let devToolsOpen = false;
    const checkDevTools = () => {
      const threshold = 160;
      const heightDiff = window.outerHeight - window.innerHeight;
      const widthDiff = window.outerWidth - window.innerWidth;
      
      if (heightDiff > threshold || widthDiff > threshold) {
        if (!devToolsOpen) {
          devToolsOpen = true;
          handleDevToolsDetection();
        }
      } else {
        devToolsOpen = false;
      }
    };
    
    // Browser extension detection
    const detectBrowserExtensions = () => {
      // Common screenshot extension detection
      const suspiciousExtensions = [
        'chrome-extension://',
        'moz-extension://',
        'ms-browser-extension://',
        'safari-extension://'
      ];
      
      // Check for common screenshot extension artifacts
      const extensionElements = document.querySelectorAll('[class*="screenshot"], [id*="screenshot"], [class*="capture"], [id*="capture"]');
      
      if (extensionElements.length > 0) {
        console.log('[ExamSecurityMode] Potential screenshot extension detected');
        applyBlurEffect(40, 'extension-detected');
        
        enqueueSnackbar('⚠️ Screenshot extensions detected! Please disable all browser extensions.', {
          variant: 'warning',
          anchorOrigin: {
            vertical: 'top',
            horizontal: 'center',
          },
          autoHideDuration: 8000
        });
        
        setTimeout(() => removeBlurEffect('extension-detected'), 6000);
      }
      
      // Check for injected scripts that might be screenshot tools
      const scripts = Array.from(document.scripts);
      const suspiciousScripts = scripts.filter(script => 
        script.src && suspiciousExtensions.some(ext => script.src.includes(ext))
      );
      
      if (suspiciousScripts.length > 0) {
        console.log('[ExamSecurityMode] Suspicious extension scripts detected');
        applyBlurEffect(50, 'suspicious-scripts');
        
        enqueueSnackbar('🚫 Unauthorized scripts detected! Exam security compromised.', {
          variant: 'error',
          anchorOrigin: {
            vertical: 'center',
            horizontal: 'center',
          },
          autoHideDuration: 10000
        });
        
        setTimeout(() => removeBlurEffect('suspicious-scripts'), 8000);
      }
    };
    
    // Advanced screenshot attempt detection via DOM manipulation
    const detectDOMManipulation = () => {
      // Monitor for new elements that might be screenshot overlays
      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (mutation.type === 'childList') {
            mutation.addedNodes.forEach((node) => {
              if (node.nodeType === Node.ELEMENT_NODE) {
                const element = node;
                const suspiciousClasses = ['screenshot', 'capture', 'snip', 'clip', 'grab'];
                const suspiciousIds = ['screenshot', 'capture', 'snip', 'clip', 'grab'];
                
                const hasSuspiciousClass = suspiciousClasses.some(cls => 
                  element.className && element.className.toLowerCase().includes(cls)
                );
                
                const hasSuspiciousId = suspiciousIds.some(id => 
                  element.id && element.id.toLowerCase().includes(id)
                );
                
                if (hasSuspiciousClass || hasSuspiciousId) {
                  console.log('[ExamSecurityMode] Suspicious DOM element detected:', element);
                  element.remove(); // Remove the suspicious element
                  
                  applyBlurEffect(35, 'dom-manipulation');
                  
                  enqueueSnackbar('🚫 Suspicious content blocked! Screenshot tools detected.', {
                    variant: 'error',
                    anchorOrigin: {
                      vertical: 'top',
                      horizontal: 'center',
                    },
                    autoHideDuration: 6000
                  });
                  
                  setTimeout(() => removeBlurEffect('dom-manipulation'), 4000);
                }
              }
            });
          }
        });
      });
      
      // Start observing
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'id']
      });
      
      return observer;
    };
    
    // Add DevTools detection
    const devToolsInterval = setInterval(checkDevTools, 1000);
    
    // Set up clipboard monitoring interval
    const clipboardInterval = setInterval(monitorClipboard, 2000);
    
    // Set up browser extension detection
    const extensionInterval = setInterval(detectBrowserExtensions, 3000);
    
    // Set up DOM manipulation monitoring
    const domObserver = detectDOMManipulation();
    
    // COMPREHENSIVE EVENT LISTENERS
    // Keyboard events (single registration to prevent loops)
    document.addEventListener('keydown', handleKeyDown, true); // Capture phase only
    
    // Mouse and touch events
    document.addEventListener('contextmenu', handleContextMenu, true);
    document.addEventListener('mousedown', handleMouseDown, true);
    document.addEventListener('mousemove', handleMouseMove, true);
    document.addEventListener('selectstart', handleSelectStart, true);
    document.addEventListener('dragstart', handleDragStart, true);
    document.addEventListener('drop', handleDragStart, true);
    document.addEventListener('touchstart', handleTouchStart, true);
    
    // Fullscreen events
    document.addEventListener('fullscreenchange', handleFullScreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullScreenChange);
    document.addEventListener('mozfullscreenchange', handleFullScreenChange);
    document.addEventListener('MSFullscreenChange', handleFullScreenChange);
    
    // Window and focus events
    window.addEventListener('focus', handleWindowFocus);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('resize', checkDevTools);
    
    // Additional security events
    window.addEventListener('beforeunload', (e) => {
      if (isActive && !isAdmin && !isExamSubmitted) {
        e.preventDefault();
        e.returnValue = 'Are you sure you want to leave the exam?';
        return 'Are you sure you want to leave the exam?';
      }
    });
    
    // Prevent common browser shortcuts using CSS (additional layer)
    const styleElement = document.createElement('style');
    styleElement.textContent = `
      * {
        -webkit-user-select: none !important;
        -moz-user-select: none !important;
        -ms-user-select: none !important;
        user-select: none !important;
        -webkit-touch-callout: none !important;
        -webkit-tap-highlight-color: transparent !important;
      }
      
      input, textarea, [contenteditable="true"] {
        -webkit-user-select: text !important;
        -moz-user-select: text !important;
        -ms-user-select: text !important;
        user-select: text !important;
      }
      
      body {
        -webkit-app-region: no-drag !important;
        overscroll-behavior: none !important;
      }
      
      /* Hide potential screenshot extension UI */
      [class*="screenshot"]:not(.exam-security-mode *),
      [id*="screenshot"]:not(.exam-security-mode *),
      [class*="capture"]:not(.exam-security-mode *),
      [id*="capture"]:not(.exam-security-mode *) {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
      }
    `;
    document.head.appendChild(styleElement);
    
    // Automatically enter fullscreen mode when exam starts
    if (!checkFullScreenState() && !fullScreenError && !fullscreenAttempted.current) {
      fullscreenAttempted.current = true;
      // Directly request fullscreen mode
      try {
        const element = document.documentElement;
        if (element.requestFullscreen) {
          element.requestFullscreen();
        } else if (element.mozRequestFullScreen) {
          element.mozRequestFullScreen();
        } else if (element.webkitRequestFullscreen) {
          element.webkitRequestFullscreen();
        } else if (element.msRequestFullscreen) {
          element.msRequestFullscreen();
        }
      } catch (error) {
        console.error('[ExamSecurityMode] Auto fullscreen error:', error);
        // Fall back to showing dialog if direct attempt fails
        setShowFullscreenDialog(true);
      }
    }

    // Cleanup function to remove event listeners and exit fullscreen
    return () => {
      console.log('[ExamSecurityMode] Cleaning up security mode');
      
      // Deactivate paste blocker
      console.log('[ExamSecurityMode] Deactivating paste blocker');
      pasteBlocker.deactivate();
      
      // Exit full-screen mode if active
      if (checkFullScreenState()) {
        exitFullScreen();
      }
      
      // Remove blur effects
      removeBlurEffect('cleanup');
      
      // Clear intervals
      if (devToolsInterval) {
        clearInterval(devToolsInterval);
      }
      if (clipboardInterval) {
        clearInterval(clipboardInterval);
      }
      if (extensionInterval) {
        clearInterval(extensionInterval);
      }
      
      // Disconnect DOM observer
      if (domObserver) {
        domObserver.disconnect();
      }
      
      // Remove keyboard event listener
      document.removeEventListener('keydown', handleKeyDown, true);
      
      // Send deactivation event to test server
      testSocketManager.sendEvent({
        type: 'SECURITY_MODE_DEACTIVATED',
        examId: examId,
        component: 'ExamSecurityMode',
        timestamp: new Date().toISOString()
      });
      
      // Mouse and touch event listeners...
      document.removeEventListener('contextmenu', handleContextMenu, true);
      document.removeEventListener('mousedown', handleMouseDown, true);
      document.removeEventListener('mousemove', handleMouseMove, true);
      document.removeEventListener('selectstart', handleSelectStart, true);
      document.removeEventListener('dragstart', handleDragStart, true);
      document.removeEventListener('drop', handleDragStart, true);
      document.removeEventListener('touchstart', handleTouchStart, true);
      
      // Remove fullscreen event listeners
      document.removeEventListener('fullscreenchange', handleFullScreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullScreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullScreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullScreenChange);
      
      // Remove window and focus event listeners
      window.removeEventListener('focus', handleWindowFocus);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('resize', checkDevTools);
      
      // Remove the security CSS
      const styleElements = document.querySelectorAll('style');
      styleElements.forEach(style => {
        if (style.textContent && style.textContent.includes('-webkit-user-select: none')) {
          style.remove();
        }
      });
      
      // Reset CSS properties that might have been modified
      document.body.style.userSelect = '';
      document.body.style.webkitUserSelect = '';
      document.body.style.mozUserSelect = '';
      document.body.style.msUserSelect = '';
    };
  }, [
    isActive, 
    isAdmin,
    isExamSubmitted,
    exitFullScreen, 
    handleFullScreenChange, 
    handleKeyDown, 
    handleContextMenu, 
    checkFullScreenState,
    fullScreenError,
    applyBlurEffect,
    removeBlurEffect
  ]);

  // Listen for custom exam submission events
  useEffect(() => {
    const handleExamSubmittedEvent = (event) => {
      if (event.detail && event.detail.submitted) {
        console.log('[ExamSecurityMode] Exam submitted event received:', event.detail);
        setIsExamSubmitted(true);
        window.examSubmittedFlag = true;
        
        // Ensure we exit full-screen mode immediately
        if (checkFullScreenState()) {
          exitFullScreen();
        }
      }
    };
    
    // Add event listener for custom event
    document.addEventListener('examSubmitted', handleExamSubmittedEvent);
    
    return () => {
      document.removeEventListener('examSubmitted', handleExamSubmittedEvent);
    };
  }, [checkFullScreenState, exitFullScreen]);

  return (
    <div className="exam-security-mode" style={{ height: '100%', position: 'relative' }}>
      {children}
      
      {/* Security Status Indicator */}
      {isActive && !isAdmin && !isExamSubmitted && (
        <Box
          sx={{
            position: 'fixed',
            bottom: 16,
            right: 16,
            zIndex: 9997,
            bgcolor: 'success.main',
            color: 'white',
            p: 1,
            borderRadius: '50%',
            width: 48,
            height: 48,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            animation: 'securityPulse 2s infinite',
            cursor: 'help',
            boxShadow: 3,
          }}
          title="Exam Security Active - Screenshot Protection Enabled"
        >
          🛡️
        </Box>
      )}
      
      {/* Enhanced Blur Overlay for Security Violations */}
      {isBlurred && (
        <Box
          sx={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            backdropFilter: `blur(${blurIntensity}px)`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 9998,
            color: 'white',
            textAlign: 'center',
            animation: 'blurFadeIn 0.3s ease-in-out',
          }}
        >
          <Typography variant="h3" sx={{ mb: 2, fontWeight: 'bold', color: '#ff4444' }}>
            🚫 SECURITY VIOLATION DETECTED
          </Typography>
          <Typography variant="h5" sx={{ mb: 3, color: '#ffaa00' }}>
            Screenshot attempt blocked for exam integrity
          </Typography>
          <Box sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 1,
            animation: 'pulse 2s infinite',
            flexDirection: 'column'
          }}>
            <Typography variant="h6" sx={{ color: '#ffffff' }}>
              Content is protected during security check
            </Typography>
            <Typography variant="body1" sx={{ mt: 2, opacity: 0.8 }}>
              Please wait or return focus to continue...
            </Typography>
          </Box>
        </Box>
      )}
      
      {/* Fullscreen request dialog - triggered by user interaction */}
      <Dialog
        open={showFullscreenDialog && !isFullScreen && isActive && !isAdmin && !isExamSubmitted}
        onClose={(_, reason) => {
          if (reason !== 'backdropClick' && reason !== 'escapeKeyDown') {
            setShowFullscreenDialog(false);
          }
        }}
        disableEscapeKeyDown
      >
        <DialogTitle>
          Enter Fullscreen Mode
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mb: 2 }}>
            <Typography variant="body1" gutterBottom>
              For security reasons, the exam must be taken in fullscreen mode.
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Click the button below to enter fullscreen mode. This is required by most educational institutions.
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, pt: 0, display: 'flex', justifyContent: 'space-between' }}>
          <Button 
            onClick={handleProceedWithoutFullscreen}
            color="inherit"
            size="small"
          >
            Continue without fullscreen
          </Button>
          <Button
            onClick={handleManualFullScreen}
            variant="contained"
            color="primary"
            startIcon={<Fullscreen />}
            autoFocus
          >
            Enter Fullscreen
          </Button>
        </DialogActions>
      </Dialog>

      {/* Fullscreen error with manual trigger option - as a backup */}
      {isActive && !isAdmin && !isExamSubmitted && !window.examSubmittedFlag && fullScreenError && !showFullscreenDialog && !isFullScreen && (
        <Box
          sx={{
            position: 'fixed',
            top: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 9999,
            width: { xs: '90%', sm: '80%', md: '50%' },
            bgcolor: 'background.paper',
            p: 2,
            borderRadius: 1,
            boxShadow: 3,
            textAlign: 'center',
          }}
        >
          <Typography variant="subtitle1" gutterBottom>
            We couldn't enter full-screen mode automatically.
          </Typography>
          <Box sx={{ mt: 2, mb: 2 }}>
            <Button
              variant="contained"
              color="primary"
              startIcon={<Fullscreen />}
              onClick={handleManualFullScreen}
            >
              Try Again
            </Button>
          </Box>
          <Typography variant="body2" color="text.secondary">
            If you continue to have issues, you can proceed with the exam in normal mode.
          </Typography>
        </Box>
      )}
      
      {/* CSS animations for blur effects and security indicator */}
      <style jsx>{`
        @keyframes blurFadeIn {
          from {
            opacity: 0;
            backdrop-filter: blur(0px);
          }
          to {
            opacity: 1;
            backdrop-filter: blur(${blurIntensity}px);
          }
        }
        
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.7;
          }
        }
        
        @keyframes securityPulse {
          0% {
            transform: scale(1);
            box-shadow: 0 0 0 0 rgba(76, 175, 80, 0.7);
          }
          70% {
            transform: scale(1.05);
            box-shadow: 0 0 0 10px rgba(76, 175, 80, 0);
          }
          100% {
            transform: scale(1);
            box-shadow: 0 0 0 0 rgba(76, 175, 80, 0);
          }
        }
      `}</style>
    </div>
  );
};

export default ExamSecurityMode;
import React, { useEffect, useState, useCallback } from 'react';
import { useSnackbar } from 'notistack';
import { Alert } from '@mui/material';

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
  const { enqueueSnackbar } = useSnackbar();
  // Track if exam has been submitted to prevent multiple notifications
  const [isExamSubmitted, setIsExamSubmitted] = useState(examSubmitted || false);

  // Update internal state when external examSubmitted prop changes
  useEffect(() => {
    if (examSubmitted) {
      console.log('[ExamSecurityMode] Exam submitted status received from parent');
      setIsExamSubmitted(true);
    }
  }, [examSubmitted]);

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

  // Function to enter full-screen mode
  const enterFullScreen = useCallback(async () => {
    // Don't attempt if already in full-screen mode
    if (checkFullScreenState()) {
      return;
    }
    
    try {
      console.log('[ExamSecurityMode] Requesting full-screen mode');
      const element = document.documentElement;
      
      // Try all possible browser-specific methods
      if (element.requestFullscreen) {
        await element.requestFullscreen();
      } else if (element.mozRequestFullScreen) { // Firefox
        await element.mozRequestFullScreen();
      } else if (element.webkitRequestFullscreen) { // Chrome, Safari
        await element.webkitRequestFullscreen();
      } else if (element.msRequestFullscreen) { // IE/Edge
        await element.msRequestFullscreen();
      }
      
      // Update state after a short delay to ensure browser has processed the request
      setTimeout(() => {
        checkFullScreenState();
      }, 100);
      
    } catch (error) {
      console.error('[ExamSecurityMode] Failed to enter full-screen:', error);
      enqueueSnackbar('Please click anywhere on the screen to enter full-screen mode', { 
        variant: 'warning',
        anchorOrigin: {
          vertical: 'top',
          horizontal: 'center',
        }
      });
    }
  }, [checkFullScreenState, enqueueSnackbar]);

  // Function to exit full-screen mode
  const exitFullScreen = useCallback(async () => {
    // Don't attempt if not in full-screen mode
    if (!checkFullScreenState()) {
      return;
    }
    
    try {
      console.log('[ExamSecurityMode] Exiting full-screen mode');
      
      if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.mozCancelFullScreen) {
        await document.mozCancelFullScreen();
      } else if (document.webkitExitFullscreen) {
        await document.webkitExitFullscreen();
      } else if (document.msExitFullscreen) {
        await document.msExitFullscreen();
      }
      
      // Update state after a short delay
      setTimeout(() => {
        checkFullScreenState();
      }, 100);
      
    } catch (error) {
      console.error('[ExamSecurityMode] Failed to exit full-screen:', error);
    }
  }, [checkFullScreenState]);

  // Handle keyboard shortcuts
  const handleKeyDown = useCallback((event) => {
    if (!isActive || isAdmin) return;

    // Allow Escape key to exit full-screen
    if (event.key === 'Escape') {
      // Mark that the Escape key was pressed - will be used in fullscreenchange handler
      window.lastKeyPressed = 'Escape';
      console.log('[ExamSecurityMode] Escape key detected');
      return;
    }

    // Prevent common shortcuts
    if (
      (event.ctrlKey && event.key === 'c') || // Copy
      (event.ctrlKey && event.key === 'x') || // Cut
      (event.ctrlKey && event.key === 'v') || // Paste
      (event.ctrlKey && event.shiftKey && event.key === 'i') || // Inspect
      event.key === 'F12'
    ) {
      event.preventDefault();
      enqueueSnackbar('This action is not allowed during the exam', { 
        variant: 'warning',
        anchorOrigin: {
          vertical: 'top',
          horizontal: 'center',
        }
      });
    }

    // Track the last key pressed
    window.lastKeyPressed = event.key;
  }, [isActive, isAdmin, enqueueSnackbar]);

  // Handle context menu (right-click)
  const handleContextMenu = useCallback((event) => {
    if (!isActive || isAdmin) return;
    event.preventDefault();
    enqueueSnackbar('Right-click is disabled during the exam', { 
      variant: 'warning',
      anchorOrigin: {
        vertical: 'top',
        horizontal: 'center',
      }
    });
  }, [isActive, isAdmin, enqueueSnackbar]);

  // Handle full-screen change
  const handleFullScreenChange = useCallback(() => {
    // Update current full-screen state
    const isCurrentlyFullScreen = checkFullScreenState();
    
    console.log('[ExamSecurityMode] Full-screen state changed:', isCurrentlyFullScreen ? 'entered' : 'exited');

    // Create a flag to determine if this is an intentional auto-exit from answer submission
    const isAutoExitFromAnswerSubmission = window.autoExitFullScreenTriggered === true;
    
    // Only process further if exam is active and we've exited full-screen
    if (isActive && !isAdmin && !isCurrentlyFullScreen) {
      // Check if the most recent key pressed was Escape
      const wasEscapePressed = window.lastKeyPressed === 'Escape';
      console.log('[ExamSecurityMode] Exit caused by Escape key?', wasEscapePressed);
      console.log('[ExamSecurityMode] Exit caused by answer submission?', isAutoExitFromAnswerSubmission);
      
      // Don't re-enter if intentional auto-exit from answer submission
      if (isAutoExitFromAnswerSubmission) {
        console.log('[ExamSecurityMode] Allowing auto-exit from answer submission');
        // Reset the auto-exit flag after processing
        window.autoExitFullScreenTriggered = false;
        return;
      }
      
      if (!wasEscapePressed && !isExamSubmitted) {
        // Re-enter full-screen if accidentally exited and not via Escape key
        // but only if the exam hasn't been submitted yet
        console.log('[ExamSecurityMode] Auto re-entering full-screen mode');
        enterFullScreen();
        enqueueSnackbar('Please remain in full-screen mode during the exam', { 
          variant: 'warning',
          anchorOrigin: {
            vertical: 'top',
            horizontal: 'center',
          }
        });
      } else if (wasEscapePressed) {
        // Clear the last key pressed
        window.lastKeyPressed = null;
        
        // If the user manually exited via Escape and it's not already submitted
        if (!isExamSubmitted) {
          console.log('[ExamSecurityMode] Escape key exit detected - submitting exam');
          setIsExamSubmitted(true);
          
          // Call the onExit callback to notify parent component
          if (typeof onExit === 'function') {
            onExit();
          }
          
          // Show success message in normal screen mode
          enqueueSnackbar('Exam submitted successfully!', {
            variant: 'success',
            anchorOrigin: {
              vertical: 'top',
              horizontal: 'center',
            }
          });
        }
      }
    }
  }, [isActive, isAdmin, isExamSubmitted, enterFullScreen, checkFullScreenState, enqueueSnackbar, onExit]);

  // Set up full-screen listeners and enter full-screen mode when component mounts
  useEffect(() => {
    // Check if we should be in security mode
    if (!isActive || isAdmin) {
      exitFullScreen();
      return;
    }

    console.log('[ExamSecurityMode] Setting up security mode');
    
    // Initial check of full-screen state
    const initialFullScreenCheck = checkFullScreenState();
    console.log('[ExamSecurityMode] Initial full-screen state:', initialFullScreenCheck);
    
    // Add event listeners
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('fullscreenchange', handleFullScreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullScreenChange);
    document.addEventListener('mozfullscreenchange', handleFullScreenChange);
    document.addEventListener('MSFullscreenChange', handleFullScreenChange);
    
    // Enter full-screen mode if not already in it
    if (!initialFullScreenCheck) {
      // Try entering after a small delay to ensure DOM is fully ready
      setTimeout(() => {
        console.log('[ExamSecurityMode] Initial full-screen request');
        enterFullScreen();
      }, 500);
    }

    // Cleanup function
    return () => {
      console.log('[ExamSecurityMode] Cleaning up security mode');
      
      // Exit full-screen mode if we were the ones who entered it
      exitFullScreen();
      
      // Remove event listeners
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('fullscreenchange', handleFullScreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullScreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullScreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullScreenChange);
    };
  }, [
    isActive, 
    isAdmin, 
    exitFullScreen, 
    enterFullScreen,
    handleFullScreenChange, 
    handleKeyDown, 
    handleContextMenu, 
    checkFullScreenState
  ]);

  // Listen for exam submission events from AttendExam
  useEffect(() => {
    const handleExamSubmittedEvent = (event) => {
      if (event.detail && event.detail.submitted) {
        console.log('[ExamSecurityMode] Exam submitted event received:', event.detail);
        setIsExamSubmitted(true);
        
        // Ensure we exit full-screen mode when the exam is submitted
        if (checkFullScreenState()) {
          exitFullScreen();
        }
      }
    };
    
    document.addEventListener('examSubmitted', handleExamSubmittedEvent);
    
    return () => {
      document.removeEventListener('examSubmitted', handleExamSubmittedEvent);
    };
  }, [checkFullScreenState, exitFullScreen]);

  // Handle beforeunload event to prevent accidental navigation
  useEffect(() => {
    const handleBeforeUnload = (event) => {
      if (isActive && !isAdmin && !isExamSubmitted) {
        event.preventDefault();
        event.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isActive, isAdmin, isExamSubmitted]);

  // Handle clicks on the document to request full-screen mode (for browsers that require user interaction)
  useEffect(() => {
    if (!isActive || isAdmin || isExamSubmitted) {
      return;
    }
    
    const handleDocumentClick = () => {
      if (!checkFullScreenState()) {
        enterFullScreen();
      }
    };
    
    document.addEventListener('click', handleDocumentClick, { once: true });
    return () => {
      document.removeEventListener('click', handleDocumentClick);
    };
  }, [isActive, isAdmin, isExamSubmitted, checkFullScreenState, enterFullScreen]);

  return (
    <div className="exam-security-mode" style={{ height: '100%' }}>
      {children}
      {isActive && !isAdmin && !isFullScreen && !isExamSubmitted && (
        <Alert 
          severity="warning" 
          sx={{ 
            position: 'fixed', 
            top: 16, 
            left: '50%', 
            transform: 'translateX(-50%)',
            zIndex: 9999,
            boxShadow: 3,
            width: { xs: '90%', sm: '80%', md: '50%' }
          }}
        >
          Please enter full-screen mode to continue the exam
        </Alert>
      )}
    </div>
  );
};

export default ExamSecurityMode;
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useSnackbar } from 'notistack';
import { Alert, Button, Box, Typography, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { Fullscreen } from '@mui/icons-material';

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
  const { enqueueSnackbar } = useSnackbar();
  
  // Track if exam has been submitted to prevent multiple notifications
  const [isExamSubmitted, setIsExamSubmitted] = useState(examSubmitted || false);
  const fullscreenAttempted = useRef(false);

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

  // Handle keyboard shortcuts
  const handleKeyDown = useCallback((event) => {
    if (!isActive || isAdmin || isExamSubmitted) return;

    // Allow Escape key to exit full-screen
    if (event.key === 'Escape') {
      // Mark that the Escape key was pressed - will be used in fullscreenchange handler
      window.lastKeyPressed = 'Escape';
      console.log('[ExamSecurityMode] Escape key detected');
      return;
    }

    // Prevent common shortcuts that could be used to cheat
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
  }, [isActive, isAdmin, isExamSubmitted, enqueueSnackbar]);

  // Handle context menu (right-click)
  const handleContextMenu = useCallback((event) => {
    if (!isActive || isAdmin || isExamSubmitted) return;
    event.preventDefault();
    enqueueSnackbar('Right-click is disabled during the exam', { 
      variant: 'warning',
      anchorOrigin: {
        vertical: 'top',
        horizontal: 'center',
      }
    });
  }, [isActive, isAdmin, isExamSubmitted, enqueueSnackbar]);

  // Handle full-screen change event
  const handleFullScreenChange = useCallback(() => {
    // Update current full-screen state
    const isCurrentlyFullScreen = checkFullScreenState();
    
    console.log('[ExamSecurityMode] Full-screen state changed:', isCurrentlyFullScreen ? 'entered' : 'exited');

    // Check various flags to determine if this is an intentional exit
    const isAutoExitFromSubmission = window.autoExitFullScreenTriggered === true;
    const isExamSubmittedGlobally = window.examSubmittedFlag === true;
    const wasEscapePressed = window.lastKeyPressed === 'Escape';
    
    console.log('[ExamSecurityMode] Exit flags:', {
      isAutoExit: isAutoExitFromSubmission,
      isSubmitted: isExamSubmittedGlobally || isExamSubmitted,
      wasEscapePressed
    });
    
    // Only process further if we've exited fullscreen and need to take action
    if (isActive && !isAdmin && !isCurrentlyFullScreen) {
      // Don't re-enter if exam is submitted or it's an intentional exit
      if (isAutoExitFromSubmission || isExamSubmittedGlobally || isExamSubmitted) {
        console.log('[ExamSecurityMode] Allowing fullscreen exit due to submission');
        window.autoExitFullScreenTriggered = false;
        return;
      }
      
      if (!wasEscapePressed && !isExamSubmitted && !fullScreenError) {
        // Re-enter full-screen if accidentally exited and not via Escape key
        console.log('[ExamSecurityMode] Auto re-entering full-screen mode');
        // Show dialog instead of auto re-entering, which may fail
        setShowFullscreenDialog(true);
        
        enqueueSnackbar('Please remain in full-screen mode during the exam', { 
          variant: 'warning',
          anchorOrigin: {
            vertical: 'top',
            horizontal: 'center',
          }
        });
      } else if (wasEscapePressed && !isExamSubmitted) {
        // Clear the last key pressed
        window.lastKeyPressed = null;
        
        // If user manually exited via Escape and exam isn't already submitted
        console.log('[ExamSecurityMode] Escape key exit detected - notifying parent');
        setIsExamSubmitted(true);
        window.examSubmittedFlag = true;
        
        // Call the onExit callback to notify parent component
        if (typeof onExit === 'function') {
          onExit();
        }
      }
    }
  }, [isActive, isAdmin, isExamSubmitted, checkFullScreenState, enqueueSnackbar, onExit, fullScreenError]);

  // Set up event listeners when component mounts or security mode activates
  useEffect(() => {
    // Don't do anything if security mode is disabled, user is admin, or exam is submitted
    if (!isActive || isAdmin || isExamSubmitted || window.examSubmittedFlag) {
      // Ensure we're out of fullscreen mode if needed
      if (checkFullScreenState()) {
        exitFullScreen();
      }
      return;
    }

    console.log('[ExamSecurityMode] Setting up security mode event listeners');
    
    // Add event listeners
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('fullscreenchange', handleFullScreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullScreenChange);
    document.addEventListener('mozfullscreenchange', handleFullScreenChange);
    document.addEventListener('MSFullscreenChange', handleFullScreenChange);
    
    // Automatically enter fullscreen mode when exam starts
    // This will bypass the fullscreen dialog and immediately go fullscreen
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
      
      // Exit full-screen mode if active
      if (checkFullScreenState()) {
        exitFullScreen();
      }
      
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
    isExamSubmitted,
    exitFullScreen, 
    handleFullScreenChange, 
    handleKeyDown, 
    handleContextMenu, 
    checkFullScreenState,
    fullScreenError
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
    <div className="exam-security-mode" style={{ height: '100%' }}>
      {children}
      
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
    </div>
  );
};

export default ExamSecurityMode;
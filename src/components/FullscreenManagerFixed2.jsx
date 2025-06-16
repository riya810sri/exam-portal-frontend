import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Box, Typography, Button, Paper, Snackbar, Alert, IconButton, Tooltip } from '@mui/material';
import WarningIcon from '@mui/icons-material/Warning';
import FullscreenIcon from '@mui/icons-material/Fullscreen';
import KeyboardIcon from '@mui/icons-material/Keyboard';

/**
 * ✅ FIXED FULLSCREEN MANAGER - Simplified and Reliable
 * 
 * This version focuses on the most reliable fullscreen methods
 * and provides clear user feedback when automatic entry fails.
 */
const FullscreenManager = ({ active, onFullscreenExit, children }) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [warningCount, setWarningCount] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const [fullscreenError, setFullscreenError] = useState(false);
  const [showSnackbar, setShowSnackbar] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState('info');
  const [manualActivationNeeded, setManualActivationNeeded] = useState(false);
  
  const isMounted = useRef(true);
  const retryTimeoutRef = useRef(null);
  
  // Simple and reliable fullscreen state check
  const checkFullscreenState = useCallback(() => {
    return !!(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement ||
      // Also check window dimensions as fallback
      (window.innerHeight === screen.height && window.innerWidth === screen.width)
    );
  }, []);
  
  // Show notification to user
  const showNotification = useCallback((message, severity = 'info') => {
    if (!isMounted.current) return;
    setSnackbarMessage(message);
    setSnackbarSeverity(severity);
    setShowSnackbar(true);
  }, []);
  
  // ✅ SIMPLIFIED FULLSCREEN ENTRY - Most Reliable Method
  const enterFullscreen = useCallback(async () => {
    if (!isMounted.current) return false;
    
    console.log('🖥️ [FULLSCREEN] Attempting to enter fullscreen mode');
    
    // Check if already in fullscreen
    if (checkFullscreenState()) {
      console.log('🖥️ [FULLSCREEN] Already in fullscreen mode');
      setIsFullscreen(true);
      setFullscreenError(false);
      setManualActivationNeeded(false);
      return true;
    }
    
    // Check basic support
    const hasSupport = !!(
      document.documentElement.requestFullscreen ||
      document.documentElement.webkitRequestFullscreen ||
      document.documentElement.mozRequestFullScreen ||
      document.documentElement.msRequestFullscreen
    );
    
    if (!hasSupport) {
      console.error('🖥️ [FULLSCREEN] No fullscreen support detected');
      setFullscreenError(true);
      setManualActivationNeeded(true);
      showNotification('Your browser does not support fullscreen mode. Please try pressing F11 on your keyboard.', 'warning');
      return false;
    }
    
    const element = document.documentElement;
    
    try {
      // ✅ Try the most reliable methods in order
      let success = false;
      
      // Method 1: Standard requestFullscreen (most reliable)
      if (element.requestFullscreen && !success) {
        try {
          console.log('🖥️ [FULLSCREEN] Trying standard requestFullscreen()');
          await element.requestFullscreen();
          success = true;
        } catch (e) {
          console.log('🖥️ [FULLSCREEN] Standard method failed:', e.message);
        }
      }
      
      // Method 2: Standard with options
      if (element.requestFullscreen && !success) {
        try {
          console.log('🖥️ [FULLSCREEN] Trying requestFullscreen() with options');
          await element.requestFullscreen({ navigationUI: "hide" });
          success = true;
        } catch (e) {
          console.log('🖥️ [FULLSCREEN] Standard with options failed:', e.message);
        }
      }
      
      // Method 3: WebKit (Safari, older Chrome)
      if (element.webkitRequestFullscreen && !success) {
        try {
          console.log('🖥️ [FULLSCREEN] Trying webkitRequestFullscreen()');
          element.webkitRequestFullscreen();
          success = true;
        } catch (e) {
          console.log('🖥️ [FULLSCREEN] WebKit method failed:', e.message);
        }
      }
      
      // Method 4: Mozilla (Firefox)
      if (element.mozRequestFullScreen && !success) {
        try {
          console.log('🖥️ [FULLSCREEN] Trying mozRequestFullScreen()');
          element.mozRequestFullScreen();
          success = true;
        } catch (e) {
          console.log('🖥️ [FULLSCREEN] Mozilla method failed:', e.message);
        }
      }
      
      // Method 5: Microsoft (IE/Edge)
      if (element.msRequestFullscreen && !success) {
        try {
          console.log('🖥️ [FULLSCREEN] Trying msRequestFullscreen()');
          element.msRequestFullscreen();
          success = true;
        } catch (e) {
          console.log('🖥️ [FULLSCREEN] Microsoft method failed:', e.message);
        }
      }
      
      // Check if any method worked after a delay
      setTimeout(() => {
        const isInFullscreen = checkFullscreenState();
        console.log('🖥️ [FULLSCREEN] Final state check:', isInFullscreen);
        
        if (isMounted.current) {
          setIsFullscreen(isInFullscreen);
          setFullscreenError(!isInFullscreen);
          
          if (isInFullscreen) {
            setManualActivationNeeded(false);
            showNotification('✅ Fullscreen mode activated successfully!', 'success');
          } else {
            setManualActivationNeeded(true);
            showNotification('⚠️ Automatic fullscreen failed. Please press F11 or click the fullscreen button.', 'warning');
          }
        }
      }, 500);
      
      return success;
      
    } catch (error) {
      console.error('🖥️ [FULLSCREEN] All fullscreen methods failed:', error);
      if (isMounted.current) {
        setFullscreenError(true);
        setManualActivationNeeded(true);
        showNotification('Failed to enter fullscreen mode. Please press F11 on your keyboard.', 'error');
      }
      return false;
    }
  }, [checkFullscreenState, showNotification]);
  
  // ✅ MANUAL FULLSCREEN BUTTON - User-triggered
  const handleManualFullscreen = useCallback(async () => {
    console.log('🖥️ [FULLSCREEN] Manual fullscreen button clicked');
    const success = await enterFullscreen();
    
    if (!success) {
      // If manual attempt also fails, show F11 instruction
      showNotification('Please press F11 on your keyboard to enter fullscreen mode', 'info');
    }
  }, [enterFullscreen, showNotification]);
  
  // Handle fullscreen exit
  const handleFullscreenExit = useCallback(() => {
    if (!isMounted.current) return;
    
    setWarningCount(prev => prev + 1);
    setShowWarning(true);
    
    const exitData = {
      timestamp: new Date(),
      warningCount: warningCount + 1,
      browserInfo: {
        userAgent: navigator.userAgent,
        platform: navigator.platform
      }
    };
    
    console.log('🖥️ [FULLSCREEN] Exit detected:', exitData);
    
    if (onFullscreenExit) {
      onFullscreenExit(exitData);
    }
    
    // Auto-retry fullscreen after warning
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
    }
    
    retryTimeoutRef.current = setTimeout(() => {
      if (isMounted.current && active) {
        console.log('🖥️ [FULLSCREEN] Auto-retrying fullscreen after exit');
        enterFullscreen();
      }
    }, 2000);
  }, [warningCount, onFullscreenExit, active, enterFullscreen]);
  
  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!isMounted.current) return;
      
      const isInFullscreen = checkFullscreenState();
      console.log('🖥️ [FULLSCREEN] Change detected:', isInFullscreen ? 'entered' : 'exited');
      
      setIsFullscreen(isInFullscreen);
      
      // If user exited fullscreen during active exam
      if (!isInFullscreen && active && !showWarning) {
        handleFullscreenExit();
      }
    };
    
    // Add all fullscreen change listeners
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);
    
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, [active, checkFullscreenState, handleFullscreenExit, showWarning]);
  
  // Listen for F11 key to sync state
  useEffect(() => {
    const handleF11Key = (e) => {
      if (e.key === 'F11' || e.keyCode === 122) {
        console.log('🖥️ [FULLSCREEN] F11 key detected');
        
        // Check state after F11 toggle
        setTimeout(() => {
          const isInFullscreen = checkFullscreenState();
          console.log('🖥️ [FULLSCREEN] F11 result:', isInFullscreen);
          
          if (isMounted.current) {
            setIsFullscreen(isInFullscreen);
            setFullscreenError(false);
            setManualActivationNeeded(false);
            
            if (isInFullscreen) {
              showNotification('✅ Fullscreen activated via F11 key!', 'success');
            }
          }
        }, 300);
      }
    };
    
    document.addEventListener('keydown', handleF11Key, true);
    return () => document.removeEventListener('keydown', handleF11Key, true);
  }, [checkFullscreenState, showNotification]);
  
  // Auto-enter fullscreen when component becomes active
  useEffect(() => {
    if (active && !checkFullscreenState()) {
      console.log('🖥️ [FULLSCREEN] Component activated, attempting auto-fullscreen');
      
      // Try immediately
      enterFullscreen();
      
      // Retry after a delay if first attempt fails
      setTimeout(() => {
        if (isMounted.current && active && !checkFullscreenState()) {
          console.log('🖥️ [FULLSCREEN] Retrying fullscreen entry');
          enterFullscreen();
        }
      }, 1000);
    }
  }, [active, checkFullscreenState, enterFullscreen]);
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      isMounted.current = false;
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
    };
  }, []);
  
  // ✅ RENDER UI
  if (!active) {
    return children;
  }
  
  // Show manual activation needed UI
  if (manualActivationNeeded && !isFullscreen) {
    return (
      <Box
        sx={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(0, 0, 0, 0.9)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          color: 'white'
        }}
      >
        <Paper 
          elevation={24}
          sx={{ 
            p: 4, 
            textAlign: 'center', 
            maxWidth: 500,
            backgroundColor: '#fff',
            color: '#000'
          }}
        >
          <WarningIcon sx={{ fontSize: 48, color: 'orange', mb: 2 }} />
          <Typography variant="h5" gutterBottom>
            Fullscreen Required
          </Typography>
          <Typography variant="body1" sx={{ mb: 3 }}>
            This exam requires fullscreen mode for security purposes.
            Please click the button below or press F11 on your keyboard.
          </Typography>
          
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              size="large"
              onClick={handleManualFullscreen}
              startIcon={<FullscreenIcon />}
              sx={{ minWidth: 200 }}
            >
              Enter Fullscreen
            </Button>
            
            <Tooltip title="Press F11 on your keyboard as an alternative">
              <Button
                variant="outlined"
                size="large"
                startIcon={<KeyboardIcon />}
                onClick={() => showNotification('Press F11 on your keyboard to enter fullscreen mode', 'info')}
              >
                Use F11 Key
              </Button>
            </Tooltip>
          </Box>
          
          {fullscreenError && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              If the button doesn't work, please press <strong>F11</strong> on your keyboard.
            </Alert>
          )}
        </Paper>
      </Box>
    );
  }
  
  // Show warning overlay if user exited fullscreen
  if (showWarning && !isFullscreen) {
    return (
      <Box
        sx={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(255, 0, 0, 0.9)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          color: 'white'
        }}
      >
        <Paper 
          elevation={24}
          sx={{ 
            p: 4, 
            textAlign: 'center', 
            maxWidth: 500,
            backgroundColor: '#fff',
            color: '#000'
          }}
        >
          <WarningIcon sx={{ fontSize: 48, color: 'red', mb: 2 }} />
          <Typography variant="h5" gutterBottom color="error">
            Security Violation
          </Typography>
          <Typography variant="body1" sx={{ mb: 3 }}>
            You exited fullscreen mode during the exam. Warning {warningCount}/3.
            Please return to fullscreen mode immediately.
          </Typography>
          
          <Button
            variant="contained"
            size="large"
            color="error"
            onClick={() => {
              setShowWarning(false);
              enterFullscreen();
            }}
            startIcon={<FullscreenIcon />}
          >
            Return to Fullscreen
          </Button>
        </Paper>
      </Box>
    );
  }
  
  // Normal exam content with fullscreen active
  return (
    <>
      {children}
      
      {/* Snackbar notifications */}
      <Snackbar
        open={showSnackbar}
        autoHideDuration={4000}
        onClose={() => setShowSnackbar(false)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert 
          onClose={() => setShowSnackbar(false)} 
          severity={snackbarSeverity}
          variant="filled"
        >
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </>
  );
};

export default FullscreenManager;

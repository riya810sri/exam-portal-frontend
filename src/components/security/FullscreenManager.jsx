import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Box, Typography, Button, Paper, Snackbar, Alert } from '@mui/material';
import WarningIcon from '@mui/icons-material/Warning';
import FullscreenIcon from '@mui/icons-material/Fullscreen';

const FullscreenManager = ({ active, onFullscreenExit, children }) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [warningCount, setWarningCount] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const [retryAttempts, setRetryAttempts] = useState(0);
  const [showNotification, setShowNotification] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('');
  
  const isMounted = useRef(true);
  const retryTimeoutRef = useRef(null);
  const fullscreenCheckRef = useRef(null);
  
  // Clean fullscreen state check
  const checkFullscreenState = useCallback(() => {
    return !!(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement
    );
  }, []);
  
  // Enhanced notification system
  const showMessage = useCallback((message, duration = 3000) => {
    if (!isMounted.current) return;
    setNotificationMessage(message);
    setShowNotification(true);
    setTimeout(() => {
      if (isMounted.current) {
        setShowNotification(false);
      }
    }, duration);
  }, []);
  
  // Reliable fullscreen entry with multiple fallbacks
  const enterFullscreen = useCallback(async () => {
    if (!isMounted.current || !active) return false;
    
    console.log('🖥️ [FULLSCREEN] Attempting to enter fullscreen mode');
    
    // Check if already in fullscreen
    if (checkFullscreenState()) {
      console.log('🖥️ [FULLSCREEN] Already in fullscreen mode');
      setIsFullscreen(true);
      return true;
    }
    
    const element = document.documentElement;
    let success = false;
    
    try {
      // Method 1: Standard API
      if (element.requestFullscreen && !success) {
        try {
          await element.requestFullscreen({ navigationUI: "hide" });
          success = true;
          console.log('🖥️ [FULLSCREEN] Standard method succeeded');
        } catch (e) {
          console.log('🖥️ [FULLSCREEN] Standard method failed:', e.message);
        }
      }
      
      // Method 2: WebKit (Safari, Chrome)
      if (element.webkitRequestFullscreen && !success) {
        try {
          element.webkitRequestFullscreen();
          success = true;
          console.log('🖥️ [FULLSCREEN] WebKit method succeeded');
        } catch (e) {
          console.log('🖥️ [FULLSCREEN] WebKit method failed:', e.message);
        }
      }
      
      // Method 3: Mozilla (Firefox)
      if (element.mozRequestFullScreen && !success) {
        try {
          element.mozRequestFullScreen();
          success = true;
          console.log('🖥️ [FULLSCREEN] Mozilla method succeeded');
        } catch (e) {
          console.log('🖥️ [FULLSCREEN] Mozilla method failed:', e.message);
        }
      }
      
      // Method 4: Microsoft (IE/Edge)
      if (element.msRequestFullscreen && !success) {
        try {
          element.msRequestFullscreen();
          success = true;
          console.log('🖥️ [FULLSCREEN] Microsoft method succeeded');
        } catch (e) {
          console.log('🖥️ [FULLSCREEN] Microsoft method failed:', e.message);
        }
      }
      
      // Verify after delay
      setTimeout(() => {
        if (!isMounted.current) return;
        
        const actuallyFullscreen = checkFullscreenState();
        setIsFullscreen(actuallyFullscreen);
        
        if (actuallyFullscreen) {
          console.log('🖥️ [FULLSCREEN] Successfully entered fullscreen');
          setRetryAttempts(0);
          showMessage('✅ Fullscreen mode activated');
        } else {
          console.log('🖥️ [FULLSCREEN] Failed to enter fullscreen');
          setRetryAttempts(prev => prev + 1);
          if (retryAttempts < 2) {
            // Retry after a short delay
            setTimeout(() => {
              if (isMounted.current && active) {
                enterFullscreen();
              }
            }, 1000);
          } else {
            showMessage('⚠️ Please press F11 to enter fullscreen mode', 5000);
          }
        }
      }, 500);
      
      return success;
      
    } catch (error) {
      console.error('🖥️ [FULLSCREEN] All methods failed:', error);
      setRetryAttempts(prev => prev + 1);
      showMessage('Failed to enter fullscreen. Please press F11', 5000);
      return false;
    }
  }, [active, checkFullscreenState, retryAttempts, showMessage]);
  
  // Handle fullscreen change events
  const handleFullscreenChange = useCallback(() => {
    if (!isMounted.current) return;
    
    const isInFullscreen = checkFullscreenState();
    console.log('🖥️ [FULLSCREEN] Change detected:', isInFullscreen ? 'entered' : 'exited');
    
    setIsFullscreen(isInFullscreen);
    
    // If user exited fullscreen during active exam
    if (!isInFullscreen && active && !showWarning) {
      setWarningCount(prev => prev + 1);
      setShowWarning(true);
      
      const exitData = {
        timestamp: new Date(),
        warningCount: warningCount + 1
      };
      
      if (onFullscreenExit) {
        onFullscreenExit(exitData);
      }
      
      // Clear any existing retry timeout
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
      
      // Auto re-enter fullscreen after warning
      retryTimeoutRef.current = setTimeout(() => {
        if (isMounted.current && active) {
          console.log('🖥️ [FULLSCREEN] Auto-retrying fullscreen after exit');
          setShowWarning(false);
          enterFullscreen();
        }
      }, 3000);
    }
  }, [active, warningCount, onFullscreenExit, showWarning, enterFullscreen]);
  
  // Initialize fullscreen when component becomes active
  useEffect(() => {
    if (!active) {
      // Clear timeouts when inactive
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
      return;
    }
    
    console.log('🖥️ [FULLSCREEN] Initializing fullscreen manager');
    
    // Add event listeners
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);
    
    // Enter fullscreen with a small delay to ensure DOM is ready
    const initTimer = setTimeout(() => {
      if (isMounted.current && active) {
        enterFullscreen();
      }
    }, 100);
    
    return () => {
      // Cleanup
      clearTimeout(initTimer);
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
      
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, [active, handleFullscreenChange, enterFullscreen]);
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      isMounted.current = false;
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
    };
  }, []);
  
  // Manual fullscreen button handler
  const handleManualFullscreen = useCallback(() => {
    console.log('🖥️ [FULLSCREEN] Manual fullscreen button clicked');
    setShowWarning(false);
    enterFullscreen();
  }, [enterFullscreen]);
  
  
  return (
    <Box className="fullscreen-container" sx={{ width: '100%', height: '100%' }}>
      {/* Fullscreen Warning Modal */}
      {showWarning && (
        <Box 
          className="fullscreen-warning" 
          sx={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(220, 53, 69, 0.95)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white'
          }}
        >
          <Paper 
            className="warning-content"
            sx={{
              backgroundColor: '#343a40',
              padding: '2rem',
              borderRadius: '8px',
              maxWidth: '500px',
              textAlign: 'center',
              color: 'white',
              boxShadow: '0 8px 32px rgba(0,0,0,0.3)'
            }}
          >
            <WarningIcon sx={{ fontSize: 64, color: '#f39c12', mb: 2 }} />
            <Typography variant="h5" gutterBottom sx={{ color: 'white' }}>
              ⚠️ Security Violation
            </Typography>
            <Typography variant="body1" paragraph>
              Exiting fullscreen during an exam is not allowed.
            </Typography>
            <Typography variant="body1" sx={{ fontWeight: 'bold', mb: 2 }}>
              Warning {warningCount}/3 - This incident has been recorded.
            </Typography>
            <Typography variant="body2" paragraph>
              Returning to fullscreen mode automatically...
            </Typography>
            <Button 
              variant="contained" 
              onClick={handleManualFullscreen}
              startIcon={<FullscreenIcon />}
              sx={{ 
                mt: 2, 
                backgroundColor: 'white', 
                color: '#343a40',
                fontWeight: 'bold',
                '&:hover': {
                  backgroundColor: '#f8f9fa',
                }
              }}
            >
              Return to Fullscreen Now
            </Button>
          </Paper>
        </Box>
      )}

      {/* Success/Error Notifications */}
      <Snackbar
        open={showNotification}
        message={notificationMessage}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        sx={{ zIndex: 10000 }}
      />
      
      {children}
      
      <style jsx global>{`
        /* Fullscreen compatibility styles */
        :-webkit-full-screen {
          width: 100%;
          height: 100%;
        }
        
        :-moz-full-screen {
          width: 100%;
          height: 100%;
        }
        
        :-ms-fullscreen {
          width: 100%;
          height: 100%;
        }
        
        :fullscreen {
          width: 100%;
          height: 100%;
        }
        
        /* Prevent text selection during fullscreen violations */
        .fullscreen-warning * {
          user-select: none;
        }
      `}</style>
    </Box>
  );
};

export default FullscreenManager; 
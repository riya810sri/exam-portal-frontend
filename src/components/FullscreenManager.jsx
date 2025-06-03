import React, { useEffect, useState } from 'react';
import screenfull from 'screenfull';
import { Box, Typography, Button, Paper } from '@mui/material';
import WarningIcon from '@mui/icons-material/Warning';

const FullscreenManager = ({ active, onFullscreenExit, children }) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [warningCount, setWarningCount] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  
  // Initialize fullscreen when component mounts if active is true
  useEffect(() => {
    if (active && screenfull.isEnabled) {
      enterFullscreen();
      
      // Add event listener for change
      screenfull.on('change', handleFullscreenChange);
      
      // Cleanup
      return () => {
        if (screenfull.isEnabled && screenfull.isFullscreen) {
          screenfull.exit();
        }
        screenfull.off('change', handleFullscreenChange);
      };
    }
  }, [active]);
  
  const enterFullscreen = () => {
    if (screenfull.isEnabled && !screenfull.isFullscreen) {
      screenfull.request().then(() => {
        setIsFullscreen(true);
      }).catch(err => {
        console.error('Error enabling fullscreen:', err);
      });
    }
  };
  
  const handleFullscreenChange = () => {
    const fullscreenActive = screenfull.isFullscreen;
    setIsFullscreen(fullscreenActive);
    
    if (!fullscreenActive && active) {
      // User exited fullscreen during exam
      setWarningCount(prev => prev + 1);
      setShowWarning(true);
      
      // Notify parent component about exit
      if (onFullscreenExit) {
        onFullscreenExit({
          timestamp: new Date(),
          warningCount: warningCount + 1
        });
      }
      
      // Automatically re-enter fullscreen after warning
      setTimeout(() => {
        setShowWarning(false);
        enterFullscreen();
      }, 5000);
    }
  };
  
  return (
    <Box className="fullscreen-container" sx={{ width: '100%', height: '100%' }}>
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
            color: 'white',
            animation: 'fadeIn 0.5s'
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
              boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
              transform: 'scale(1)',
              animation: 'scaleIn 0.3s ease-out'
            }}
          >
            <WarningIcon sx={{ fontSize: 64, color: '#f39c12', mb: 2 }} />
            <Typography variant="h4" gutterBottom sx={{ color: 'white' }}>
              ⚠️ Warning: Fullscreen Exit Detected
            </Typography>
            <Typography variant="body1" paragraph>
              Exiting fullscreen during an exam is not allowed and may be considered cheating.
            </Typography>
            <Typography variant="body1" sx={{ fontWeight: 'bold', mb: 2 }}>
              This incident has been recorded. ({warningCount}/3)
            </Typography>
            <Typography variant="body1" paragraph>
              Please return to fullscreen mode to continue your exam.
            </Typography>
            <Button 
              variant="contained" 
              onClick={enterFullscreen}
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
              Return to Fullscreen
            </Button>
          </Paper>
        </Box>
      )}
      
      {children}
      
      <style jsx global>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes scaleIn {
          from { transform: scale(0.8); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        
        /* Add fullscreen compatibility styles */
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
      `}</style>
    </Box>
  );
};

export default FullscreenManager; 
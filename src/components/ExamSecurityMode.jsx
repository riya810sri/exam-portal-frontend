import React, { useEffect, useState } from 'react';
import { useSnackbar } from 'notistack';
import { Alert } from '@mui/material';

/**
 * ExamSecurityMode component that handles security features during exam
 * @param {Object} props
 * @param {boolean} props.isActive - Whether security mode is active
 * @param {boolean} props.isAdmin - Whether current user is admin
 * @param {React.ReactNode} props.children - Child components to render
 */
const ExamSecurityMode = ({ isActive, isAdmin, children }) => {
  const [isFullScreen, setIsFullScreen] = useState(false);
  const { enqueueSnackbar } = useSnackbar();

  // Function to enter full-screen mode
  const enterFullScreen = async () => {
    try {
      const element = document.documentElement;
      if (element.requestFullscreen) {
        await element.requestFullscreen();
      } else if (element.webkitRequestFullscreen) {
        await element.webkitRequestFullscreen();
      } else if (element.msRequestFullscreen) {
        await element.msRequestFullscreen();
      }
      setIsFullScreen(true);
    } catch (error) {
      console.error('Failed to enter full-screen:', error);
      enqueueSnackbar('Failed to enter full-screen mode', { 
        variant: 'error',
        anchorOrigin: {
          vertical: 'top',
          horizontal: 'center',
        }
      });
    }
  };

  // Function to exit full-screen mode
  const exitFullScreen = async () => {
    try {
      if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        await document.webkitExitFullscreen();
      } else if (document.msExitFullscreen) {
        await document.msExitFullscreen();
      }
      setIsFullScreen(false);
    } catch (error) {
      console.error('Failed to exit full-screen:', error);
    }
  };

  // Handle keyboard shortcuts
  const handleKeyDown = (event) => {
    if (!isActive || isAdmin) return;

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
  };

  // Handle context menu (right-click)
  const handleContextMenu = (event) => {
    if (!isActive || isAdmin) return;
    event.preventDefault();
    enqueueSnackbar('Right-click is disabled during the exam', { 
      variant: 'warning',
      anchorOrigin: {
        vertical: 'top',
        horizontal: 'center',
      }
    });
  };

  // Handle full-screen change
  const handleFullScreenChange = () => {
    const isCurrentlyFullScreen = !!(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.msFullscreenElement
    );

    setIsFullScreen(isCurrentlyFullScreen);

    if (isActive && !isAdmin && !isCurrentlyFullScreen) {
      // Re-enter full-screen if accidentally exited
      enterFullScreen();
      enqueueSnackbar('Please remain in full-screen mode during the exam', { 
        variant: 'warning',
        anchorOrigin: {
          vertical: 'top',
          horizontal: 'center',
        }
      });
    }
  };

  useEffect(() => {
    if (!isActive || isAdmin) {
      exitFullScreen();
      return;
    }

    // Enter full-screen when security mode is activated
    enterFullScreen();

    // Add event listeners
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('fullscreenchange', handleFullScreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullScreenChange);
    document.addEventListener('msfullscreenchange', handleFullScreenChange);

    // Cleanup function
    return () => {
      exitFullScreen();
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('fullscreenchange', handleFullScreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullScreenChange);
      document.removeEventListener('msfullscreenchange', handleFullScreenChange);
    };
  }, [isActive, isAdmin]);

  // Handle beforeunload event to prevent accidental navigation
  useEffect(() => {
    const handleBeforeUnload = (event) => {
      if (isActive && !isAdmin) {
        event.preventDefault();
        event.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isActive, isAdmin]);

  return (
    <div className="exam-security-mode" style={{ height: '100%' }}>
      {children}
      {isActive && !isAdmin && !isFullScreen && (
        <Alert 
          severity="warning" 
          sx={{ 
            position: 'fixed', 
            top: 16, 
            left: '50%', 
            transform: 'translateX(-50%)',
            zIndex: 9999,
            boxShadow: 3
          }}
        >
          Please enter full-screen mode to continue the exam
        </Alert>
      )}
    </div>
  );
};

export default ExamSecurityMode; 
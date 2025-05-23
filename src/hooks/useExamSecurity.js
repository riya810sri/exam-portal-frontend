import { useState, useCallback, useEffect } from 'react';

/**
 * Custom hook to manage exam security state and fullscreen handling
 * @param {Object} options
 * @param {boolean} options.isAdmin - Whether the current user is an admin
 * @param {function} options.onError - Optional callback when security operations fail
 * @returns {Object} Security state and control functions
 */
const useExamSecurity = ({ isAdmin = false, onError = null }) => {
  const [isSecurityActive, setIsSecurityActive] = useState(false);
  const [securityError, setSecurityError] = useState(null);
  
  // Check if exam is already submitted (using global flag)
  useEffect(() => {
    if (window.examSubmittedFlag === true) {
      setIsSecurityActive(false);
    }
  }, []);

  /**
   * Activates security mode if user is not an admin
   */
  const activateSecurityMode = useCallback(() => {
    try {
      if (!isAdmin && window.examSubmittedFlag !== true) {
        setIsSecurityActive(true);
        setSecurityError(null);
        console.log('[useExamSecurity] Security mode activated');
      }
    } catch (error) {
      console.error('[useExamSecurity] Error activating security mode:', error);
      setSecurityError(error);
      
      // Call onError callback if provided
      if (typeof onError === 'function') {
        onError(error);
      }
    }
  }, [isAdmin, onError]);

  /**
   * Deactivates security mode and ensures exit from fullscreen
   */
  const deactivateSecurityMode = useCallback(async () => {
    try {
      setIsSecurityActive(false);
      console.log('[useExamSecurity] Security mode deactivated');
      
      // Ensure we exit fullscreen mode
      const isInFullScreen = !!(
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.mozFullScreenElement ||
        document.msFullscreenElement
      );
      
      if (isInFullScreen) {
        console.log('[useExamSecurity] Exiting fullscreen mode');
        
        // Try all browser-specific methods
        if (document.exitFullscreen) {
          await document.exitFullscreen().catch(e => console.warn('Exit fullscreen error:', e));
        } else if (document.webkitExitFullscreen) {
          await document.webkitExitFullscreen();
        } else if (document.mozCancelFullScreen) {
          await document.mozCancelFullScreen();
        } else if (document.msExitFullscreen) {
          await document.msExitFullscreen();
        }
        
        // Verify exit was successful with a delay to allow browser to update
        await new Promise(resolve => setTimeout(resolve, 300));
        
        const stillInFullScreen = !!(
          document.fullscreenElement ||
          document.webkitFullscreenElement ||
          document.mozFullScreenElement ||
          document.msFullscreenElement
        );
        
        if (stillInFullScreen) {
          // If still in fullscreen, try a more aggressive approach
          console.log('[useExamSecurity] First exit attempt failed, trying alternative method');
          
          // Force body to lose focus first (helps in some browsers)
          if (document.body) {
            document.body.blur();
          }
          
          // Then try exiting again
          if (document.exitFullscreen) {
            document.exitFullscreen().catch(() => {});
          } else if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
          } else if (document.mozCancelFullScreen) {
            document.mozCancelFullScreen();
          } else if (document.msExitFullscreen) {
            document.msExitFullscreen();
          }
        }
      }
    } catch (error) {
      console.error('[useExamSecurity] Error during security deactivation:', error);
      setSecurityError(error);
      
      // Call onError callback if provided
      if (typeof onError === 'function') {
        onError(error);
      }
    }
  }, [onError]);

  return {
    isSecurityActive,
    securityError,
    activateSecurityMode,
    deactivateSecurityMode,
  };
};

export default useExamSecurity;
import { useState, useCallback, useEffect } from 'react';

/**
 * Custom hook to manage exam security state and fullscreen handling
 * @param {Object} options
 * @param {boolean} options.isAdmin - Whether the current user is an admin
 * @returns {Object} Security state and control functions
 */
const useExamSecurity = ({ isAdmin = false }) => {
  const [isSecurityActive, setIsSecurityActive] = useState(false);
  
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
    if (!isAdmin && window.examSubmittedFlag !== true) {
      setIsSecurityActive(true);
      console.log('[useExamSecurity] Security mode activated');
    }
  }, [isAdmin]);

  /**
   * Deactivates security mode and ensures exit from fullscreen
   */
  const deactivateSecurityMode = useCallback(async () => {
    setIsSecurityActive(false);
    console.log('[useExamSecurity] Security mode deactivated');
    
    // Ensure we exit fullscreen mode
    try {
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
      }
    } catch (error) {
      console.error('[useExamSecurity] Error during fullscreen exit:', error);
    }
  }, []);

  return {
    isSecurityActive,
    activateSecurityMode,
    deactivateSecurityMode,
  };
};

export default useExamSecurity;
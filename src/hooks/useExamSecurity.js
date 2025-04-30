import { useState, useCallback } from 'react';

/**
 * Custom hook to manage exam security state
 * @param {Object} options
 * @param {boolean} options.isAdmin - Whether the current user is an admin
 * @returns {Object} Security state and control functions
 */
const useExamSecurity = ({ isAdmin = false }) => {
  const [isSecurityActive, setIsSecurityActive] = useState(false);

  // Activate security mode
  const activateSecurityMode = useCallback(() => {
    if (!isAdmin) {
      setIsSecurityActive(true);
    }
  }, [isAdmin]);

  // Deactivate security mode
  const deactivateSecurityMode = useCallback(() => {
    setIsSecurityActive(false);
  }, []);

  return {
    isSecurityActive,
    activateSecurityMode,
    deactivateSecurityMode,
  };
};

export default useExamSecurity; 
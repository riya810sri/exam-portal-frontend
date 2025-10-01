import React, { useCallback, useEffect, useState } from 'react';
import ExamSecurityMode from './ExamSecurityMode';
import useExamSecurity from '../../hooks/useExamSecurity';

/**
 * Higher-order component that adds exam security features to a component
 * @param {React.ComponentType} WrappedComponent - Component to wrap with security features
 * @returns {React.ComponentType} Component with security features
 */
const withExamSecurity = (WrappedComponent) => {
  return function WithExamSecurityComponent({ isAdmin, examSubmitted: propExamSubmitted, ...props }) {
    const [internalExamSubmitted, setInternalExamSubmitted] = useState(propExamSubmitted || false);
    const [securityInitError, setSecurityInitError] = useState(false);
    
    // Combine external and internal exam submitted states
    const examSubmitted = propExamSubmitted || internalExamSubmitted || window.examSubmittedFlag;
    
    const {
      isSecurityActive,
      activateSecurityMode,
      deactivateSecurityMode,
    } = useExamSecurity({ 
      isAdmin,
      onError: (error) => {
        console.error('[withExamSecurity] Security mode activation error:', error);
        setSecurityInitError(true);
      }
    });

    // Listen for examSubmitted custom events
    useEffect(() => {
      const handleExamSubmittedEvent = (event) => {
        if (event.detail && event.detail.submitted) {
          console.log('[withExamSecurity] Exam submitted event received:', event.detail);
          setInternalExamSubmitted(true);
          window.examSubmittedFlag = true;
          
          // Ensure we deactivate security mode
          deactivateSecurityMode();
        }
      };
      
      document.addEventListener('examSubmitted', handleExamSubmittedEvent);
      
      return () => {
        document.removeEventListener('examSubmitted', handleExamSubmittedEvent);
      };
    }, [deactivateSecurityMode]);

    // Update internal state when prop changes
    useEffect(() => {
      if (propExamSubmitted) {
        setInternalExamSubmitted(true);
        window.examSubmittedFlag = true;
        deactivateSecurityMode();
      }
    }, [propExamSubmitted, deactivateSecurityMode]);

    // Handle when user exits fullscreen via Escape key
    const handleSecurityExit = useCallback(() => {
      console.log('[withExamSecurity] Security exit triggered by Escape key');
      setInternalExamSubmitted(true);
      window.examSubmittedFlag = true;
      deactivateSecurityMode();

      // If the wrapped component has an onEscapeFullScreen prop, call it
      if (props.onEscapeFullScreen && typeof props.onEscapeFullScreen === 'function') {
        props.onEscapeFullScreen();
      }
    }, [deactivateSecurityMode, props]);

    // Enhanced activate security mode with error handling
    const safeActivateSecurityMode = useCallback(() => {
      try {
        activateSecurityMode();
      } catch (error) {
        console.error('[withExamSecurity] Failed to activate security mode:', error);
        setSecurityInitError(true);
      }
    }, [activateSecurityMode]);

    // Enhanced deactivate security mode with error handling
    const safeDeactivateSecurityMode = useCallback(() => {
      try {
        deactivateSecurityMode();
      } catch (error) {
        console.error('[withExamSecurity] Failed to deactivate security mode:', error);
      }
    }, [deactivateSecurityMode]);

    // If we had a security initialization error but the exam is not submitted,
    // we should still render the wrapped component without security mode
    if (securityInitError && !examSubmitted && !isAdmin) {
      console.log('[withExamSecurity] Rendering in fallback mode due to security initialization error');
      return (
        <WrappedComponent
          {...props}
          isAdmin={isAdmin}
          examSubmitted={examSubmitted}
          activateSecurityMode={safeActivateSecurityMode}
          deactivateSecurityMode={safeDeactivateSecurityMode}
        />
      );
    }

    return (
      <ExamSecurityMode
        isActive={isSecurityActive}
        isAdmin={isAdmin}
        examSubmitted={examSubmitted}
        onExit={handleSecurityExit}
      >
        <WrappedComponent
          {...props}
          isAdmin={isAdmin}
          examSubmitted={examSubmitted}
          activateSecurityMode={safeActivateSecurityMode}
          deactivateSecurityMode={safeDeactivateSecurityMode}
        />
      </ExamSecurityMode>
    );
  };
};

export default withExamSecurity;
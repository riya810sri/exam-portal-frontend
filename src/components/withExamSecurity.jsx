import React, { useCallback, useEffect, useState } from 'react';
import ExamSecurityMode from './ExamSecurityMode';
import useExamSecurity from '../hooks/useExamSecurity';

/**
 * Higher-order component that adds exam security features to a component
 * @param {React.ComponentType} WrappedComponent - Component to wrap with security features
 * @returns {React.ComponentType} Component with security features
 */
const withExamSecurity = (WrappedComponent) => {
  return function WithExamSecurityComponent({ isAdmin, examSubmitted: propExamSubmitted, ...props }) {
    const [internalExamSubmitted, setInternalExamSubmitted] = useState(propExamSubmitted || false);
    
    // Combine external and internal exam submitted states
    const examSubmitted = propExamSubmitted || internalExamSubmitted || window.examSubmittedFlag;
    
    const {
      isSecurityActive,
      activateSecurityMode,
      deactivateSecurityMode,
    } = useExamSecurity({ isAdmin });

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
          activateSecurityMode={activateSecurityMode}
          deactivateSecurityMode={deactivateSecurityMode}
        />
      </ExamSecurityMode>
    );
  };
};

export default withExamSecurity;
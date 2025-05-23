import React, { useCallback } from 'react';
import ExamSecurityMode from './ExamSecurityMode';
import useExamSecurity from '../hooks/useExamSecurity';

/**
 * Higher-order component that adds exam security features to a component
 * @param {React.ComponentType} WrappedComponent - Component to wrap with security features
 * @returns {React.ComponentType} Component with security features
 */
const withExamSecurity = (WrappedComponent) => {
  return function WithExamSecurityComponent({ isAdmin, examSubmitted, ...props }) {
    const {
      isSecurityActive,
      activateSecurityMode,
      deactivateSecurityMode,
    } = useExamSecurity({ isAdmin });

    // Handle when user exits fullscreen via Escape key
    const handleSecurityExit = useCallback(() => {
      console.log('Security exit triggered by Escape key');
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
          activateSecurityMode={activateSecurityMode}
          deactivateSecurityMode={deactivateSecurityMode}
        />
      </ExamSecurityMode>
    );
  };
};

export default withExamSecurity;
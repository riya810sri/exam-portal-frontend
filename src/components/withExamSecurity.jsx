import React from 'react';
import ExamSecurityMode from './ExamSecurityMode';
import useExamSecurity from '../hooks/useExamSecurity';

/**
 * Higher-order component that adds exam security features to a component
 * @param {React.ComponentType} WrappedComponent - Component to wrap with security features
 * @returns {React.ComponentType} Component with security features
 */
const withExamSecurity = (WrappedComponent) => {
  return function WithExamSecurityComponent({ isAdmin, ...props }) {
    const {
      isSecurityActive,
      activateSecurityMode,
      deactivateSecurityMode,
    } = useExamSecurity({ isAdmin });

    return (
      <ExamSecurityMode
        isActive={isSecurityActive}
        isAdmin={isAdmin}
        onExit={deactivateSecurityMode}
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
import React, { useEffect, useState } from 'react';
import { useSnackbar } from 'notistack';
import examMonitor from '../../utils/examMonitor';
import securityUtils from '../../utils/securityUtils';

/**
 * ExamSecurityMonitor - Component to monitor security-related activities during exams
 * This component doesn't render any UI but handles the monitoring logic
 */
const ExamSecurityMonitor = ({ examId, isActive = true, onSecurityViolation }) => {
  const { enqueueSnackbar } = useSnackbar();
  const [securityViolations, setSecurityViolations] = useState(0);
  
  // Start monitoring when the component mounts
  useEffect(() => {
    if (!examId || !isActive) return;
    
    // Start the monitoring
    examMonitor.startMonitoring(examId);
    
    // Log that monitoring has started
    console.log(`Security monitoring activated for exam ${examId}`);
    
    // Setup tab visibility change detection
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // User switched to another tab
        const violation = {
          type: 'TAB_SWITCH',
          timestamp: new Date().toISOString(),
          details: 'User switched to another tab'
        };
        
        // Report the violation
        securityUtils.reportSecurityEvent(examId, 'TAB_SWITCH', violation);
        
        // Show warning
        enqueueSnackbar('Warning: Switching tabs during the exam is not allowed and has been recorded.', {
          variant: 'warning',
          anchorOrigin: { vertical: 'top', horizontal: 'center' }
        });
        
        // Increment violation counter
        setSecurityViolations(prev => prev + 1);
        
        // Notify parent component
        if (onSecurityViolation) {
          onSecurityViolation(violation);
        }
      }
    };
    
    // Setup new window/tab detection
    const handleBeforeUnload = (event) => {
      const violation = {
        type: 'ATTEMPT_TO_LEAVE',
        timestamp: new Date().toISOString(),
        details: 'User attempted to close or reload the page'
      };
      
      // Report the violation
      securityUtils.reportSecurityEvent(examId, 'ATTEMPT_TO_LEAVE', violation);
      
      // Standard way to show a confirmation dialog
      event.preventDefault();
      event.returnValue = 'Are you sure you want to leave the exam? This will be recorded as a security violation.';
      
      // Increment violation counter
      setSecurityViolations(prev => prev + 1);
      
      // Notify parent component
      if (onSecurityViolation) {
        onSecurityViolation(violation);
      }
    };
    
    // Setup copy/paste detection
    const handleCopyPaste = (event) => {
      const eventType = event.type.toUpperCase();
      
      const violation = {
        type: `${eventType}_ATTEMPT`,
        timestamp: new Date().toISOString(),
        details: `User attempted to ${event.type}`
      };
      
      // Report the violation
      securityUtils.reportSecurityEvent(examId, `${eventType}_ATTEMPT`, violation);
      
      // Prevent the action
      event.preventDefault();
      
      // Show warning
      enqueueSnackbar(`Warning: ${event.type} operations are not allowed during the exam.`, {
        variant: 'warning',
        anchorOrigin: { vertical: 'top', horizontal: 'center' }
      });
      
      // Increment violation counter
      setSecurityViolations(prev => prev + 1);
      
      // Notify parent component
      if (onSecurityViolation) {
        onSecurityViolation(violation);
      }
      
      return false;
    };
    
    // Add event listeners
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('copy', handleCopyPaste);
    document.addEventListener('paste', handleCopyPaste);
    document.addEventListener('cut', handleCopyPaste);
    
    // Cleanup function to remove event listeners and stop monitoring
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('copy', handleCopyPaste);
      document.removeEventListener('paste', handleCopyPaste);
      document.removeEventListener('cut', handleCopyPaste);
      
      // Stop the monitoring
      examMonitor.stopMonitoring();
      
      console.log(`Security monitoring deactivated for exam ${examId}`);
    };
  }, [examId, isActive, enqueueSnackbar, onSecurityViolation]);
  
  // Auto-submit if too many violations
  useEffect(() => {
    if (securityViolations >= 3 && onSecurityViolation) {
      onSecurityViolation({
        type: 'EXCESSIVE_VIOLATIONS',
        count: securityViolations,
        timestamp: new Date().toISOString(),
        details: 'Too many security violations detected'
      }, true); // true indicates severe violation
    }
  }, [securityViolations, onSecurityViolation]);
  
  // This component doesn't render anything visible
  return null;
};

export default ExamSecurityMonitor; 
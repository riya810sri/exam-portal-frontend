import { useState, useCallback } from 'react';
import { EnhancedExamApi } from '../api/enhancedExamApi';

/**
 * Custom hook for managing exam session conflicts
 * Provides unified interface for handling session conflict states and user choices
 */
export const useSessionConflict = () => {
  const [conflictState, setConflictState] = useState({
    isOpen: false,
    conflictData: null,
    examId: null,
    examTitle: null,
    isLoading: false,
    error: null
  });

  /**
   * Show session conflict modal with data
   */
  const showConflict = useCallback((examId, examTitle, conflictData) => {
    console.log('🔄 [CONFLICT HOOK] Showing conflict modal:', { examId, examTitle, conflictData });
    
    setConflictState({
      isOpen: true,
      conflictData,
      examId,
      examTitle,
      isLoading: false,
      error: null
    });
  }, []);

  /**
   * Hide session conflict modal
   */
  const hideConflict = useCallback(() => {
    console.log('❌ [CONFLICT HOOK] Hiding conflict modal');
    
    setConflictState(prev => ({
      ...prev,
      isOpen: false,
      isLoading: false,
      error: null
    }));
  }, []);

  /**
   * Handle user choice to continue existing session
   */
  const handleContinueExisting = useCallback(async (onSuccess, onError) => {
    console.log('✅ [CONFLICT HOOK] User chose to continue existing session');
    
    setConflictState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const result = await EnhancedExamApi.continueExistingSession(conflictState.examId);
      
      if (result.success) {
        console.log('✅ [CONFLICT HOOK] Continue session successful:', result.data);
        hideConflict();
        onSuccess && onSuccess(result.data);
      } else {
        console.error('❌ [CONFLICT HOOK] Continue session failed:', result.error);
        setConflictState(prev => ({ 
          ...prev, 
          isLoading: false, 
          error: result.error?.message || 'Failed to continue session' 
        }));
        onError && onError(result.error);
      }
    } catch (error) {
      console.error('💥 [CONFLICT HOOK] Unexpected error continuing session:', error);
      setConflictState(prev => ({ 
        ...prev, 
        isLoading: false, 
        error: 'An unexpected error occurred' 
      }));
      onError && onError(error);
    }
  }, [conflictState.examId, hideConflict]);

  /**
   * Handle user choice to start new attempt (force new)
   */
  const handleStartNew = useCallback(async (onSuccess, onError) => {
    console.log('🆕 [CONFLICT HOOK] User chose to start new attempt');
    
    setConflictState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const result = await EnhancedExamApi.forceNewAttempt(conflictState.examId);
      
      if (result.success) {
        console.log('✅ [CONFLICT HOOK] Force new attempt successful:', result.data);
        hideConflict();
        onSuccess && onSuccess(result.data);
      } else {
        console.error('❌ [CONFLICT HOOK] Force new attempt failed:', result.error);
        setConflictState(prev => ({ 
          ...prev, 
          isLoading: false, 
          error: result.error?.message || 'Failed to start new attempt' 
        }));
        onError && onError(result.error);
      }
    } catch (error) {
      console.error('💥 [CONFLICT HOOK] Unexpected error starting new attempt:', error);
      setConflictState(prev => ({ 
        ...prev, 
        isLoading: false, 
        error: 'An unexpected error occurred' 
      }));
      onError && onError(error);
    }
  }, [conflictState.examId, hideConflict]);

  /**
   * Handle cancel action
   */
  const handleCancel = useCallback(() => {
    console.log('🚫 [CONFLICT HOOK] User cancelled conflict resolution');
    hideConflict();
  }, [hideConflict]);

  /**
   * Smart attempt start with automatic conflict detection
   */
  const smartAttemptStart = useCallback(async (examId, examTitle, onSuccess, onError) => {
    console.log('🧠 [CONFLICT HOOK] Starting smart attempt for:', { examId, examTitle });

    try {
      const result = await EnhancedExamApi.smartAttemptStart(examId);

      if (result.success) {
        console.log('✅ [CONFLICT HOOK] Smart attempt successful:', result.data);
        onSuccess && onSuccess(result.data);
      } else if (result.type === 'SESSION_CONFLICT') {
        console.log('⚠️ [CONFLICT HOOK] Conflict detected, showing modal');
        showConflict(examId, examTitle, result.conflictData);
      } else {
        console.error('❌ [CONFLICT HOOK] Smart attempt failed:', result.error);
        onError && onError(result.error);
      }
    } catch (error) {
      console.error('💥 [CONFLICT HOOK] Unexpected error in smart attempt:', error);
      onError && onError(error);
    }
  }, [showConflict]);

  /**
   * Clear any error state
   */
  const clearError = useCallback(() => {
    setConflictState(prev => ({ ...prev, error: null }));
  }, []);

  return {
    // State
    conflictState,
    
    // Actions
    showConflict,
    hideConflict,
    handleContinueExisting,
    handleStartNew,
    handleCancel,
    smartAttemptStart,
    clearError,
    
    // Computed properties
    isOpen: conflictState.isOpen,
    isLoading: conflictState.isLoading,
    hasError: !!conflictState.error,
    error: conflictState.error
  };
};

export default useSessionConflict;

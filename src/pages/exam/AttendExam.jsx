import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import examAttendanceApi from        // Activate fullscreen mode and security
        if (!isAdmin) {
          console.log('🔥 [FULLSCREEN] Activating fullscreen immediately on exam start');
          setFullscreenActive(true);
          activateSecurityMode();
        }pi/examAttendanceApi';
import { EnhancedExamApi } from '../../api/enhancedExamApi';
import { useSessionConflict } from '../hooks/useSessionConflict';
import SessionConflictModal from '../components/security/SessionConflictModal';
import securityUtils from '../../utils/securityUtils';
import FullscreenManager from '../components/FullscreenManager';
import withExamSecurity from '../components/withExamSecurity';
import { useSnackbar } from 'notistack';

import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormControl,
  FormLabel,
  LinearProgress,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  Chip,
  List,
  ListItem,
  ListItemText,
  Divider
} from '@mui/material';
import { 
  AccessTime, 
  ArrowBack, 
  ArrowForward,
  Done,
  Error,
  History
} from '@mui/icons-material';

const AttendExam = ({ isAdmin: securityIsAdmin, activateSecurityMode, deactivateSecurityMode, examSubmitted: propExamSubmitted }) => {
  const { examId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { enqueueSnackbar } = useSnackbar();
  
  // Validate examId early - prevent API calls with undefined examId
  useEffect(() => {
    console.log('🔍 [VALIDATION] Checking examId:', examId);
    
    if (!examId || examId === 'undefined' || examId.trim() === '') {
      console.error('❌ [VALIDATION] Invalid examId detected:', examId);
      enqueueSnackbar('Invalid exam ID. Redirecting to available exams.', {
        variant: 'error',
        anchorOrigin: { vertical: 'top', horizontal: 'center' }
      });
      navigate('/available-exams');
      return;
    }
    
    console.log('✅ [VALIDATION] examId is valid:', examId);
  }, [examId, navigate, enqueueSnackbar]);
  
  // Early return if examId is invalid to prevent hooks from running
  if (!examId || examId === 'undefined' || examId.trim() === '') {
    return (
      <Container sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress size={60} sx={{ color: '#1a237e' }} />
        <Typography variant="h6" sx={{ color: '#1a237e', fontWeight: 500, ml: 2 }}>
          Redirecting...
        </Typography>
      </Container>
    );
  }
  
  // Check if this is a new attempt by reading the URL query parameter
  const queryParams = new URLSearchParams(location.search);
  const isNewAttempt = queryParams.get('newAttempt') === 'true';
  
  // State variables
  const [examStatus, setExamStatus] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [maxAttemptsReached, setMaxAttemptsReached] = useState(false);
  const [attemptHistory, setAttemptHistory] = useState([]);
  const [examResult, setExamResult] = useState(null);
  const [fullscreenActive, setFullscreenActive] = useState(false);
  const [fullscreenExits, setFullscreenExits] = useState([]);
  
  // Get user info and determine admin status
  const user = JSON.parse(localStorage.getItem("user"));
  const isAdmin = securityIsAdmin ?? user?.role === "admin";

  // Enhanced session conflict management
  const {
    handleContinueExisting,
    handleStartNew,
    smartAttemptStart,
    isOpen: isConflictModalOpen
  } = useSessionConflict();

  // Utility functions
  const formatTime = (minutes) => {
    if (!minutes) return '0m';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours > 0 ? hours + 'h ' : ''}${mins}m`;
  };

  const calculateProgress = () => {
    if (!examStatus?.totalPages) return 0;
    return (currentPage / examStatus.totalPages) * 100;
  };

  // Fetch exam data on component mount
  useEffect(() => {
    const fetchExamData = async () => {
      try {
        setLoading(true);
        console.log('🔄 [ENHANCED] Fetching exam data for ID:', examId, isNewAttempt ? '(New Attempt)' : '(Continue/Resume)');
        
        let response;
        if (isNewAttempt) {
          // For new attempts, use the enhanced API to start a new session
          console.log('🆕 [ENHANCED] Starting new attempt with conflict detection');
          response = await EnhancedExamApi.smartAttemptStart(examId);
        } else {
          // For continuing sessions, use enhanced API with conflict detection
          console.log('🔄 [ENHANCED] Continuing session with conflict detection');
          response = await EnhancedExamApi.continueExistingSession(examId);
        }
        
        console.log('✅ [ENHANCED] Exam details response:', response);
        
        if (!response || !response.data) {
          throw new Error('No response from enhanced exam API');
        }

        setExamStatus(response.data);
        
        if (response.data.maxAttemptsReached) {
          setMaxAttemptsReached(true);
          return;
        }
        
        if (response.data.completed) {
          const result = await examAttendanceApi.getExamResults(examId, isNewAttempt);
          setExamResult(result.data);
          return;
        }
        
        // Set time remaining if available
        if (response.data.remainingTime) {
          setTimeRemaining(response.data.remainingTime);
        }
        
        // Fetch first question
        await fetchQuestion(1);
        
        // Activate fullscreen mode and security
        if (!isAdmin) {
          console.log('� [FULLSCREEN] Activating fullscreen immediately on exam start');
          // setFullscreenActive(true);
          // activateSecurityMode();
        }
        
      } catch (error) {
        console.error('❌ [ENHANCED] Error fetching exam data:', error);
        
        // Handle session conflicts (409 responses)
        if (error.status === 409 && error.data?.sessionConflict) {
          console.log('🔀 [ENHANCED] Session conflict detected, showing modal');
          // The SessionConflictModal will be automatically shown by useSessionConflict hook
          return;
        }
        
        // Handle other specific errors
        if (error.status === 403) {
          enqueueSnackbar('Access denied. You may not have permission to access this exam.', {
            variant: 'error',
            anchorOrigin: { vertical: 'top', horizontal: 'center' }
          });
          navigate('/available-exams');
          return;
        }
        
        if (error.status === 404) {
          enqueueSnackbar('Exam not found or no longer available.', {
            variant: 'error',
            anchorOrigin: { vertical: 'top', horizontal: 'center' }
          });
          navigate('/available-exams');
          return;
        }
        
        enqueueSnackbar('Failed to load exam. Please try again.', {
          variant: 'error',
          anchorOrigin: { vertical: 'top', horizontal: 'center' }
        });
      } finally {
        setLoading(false);
      }
    };

    fetchExamData();
  }, [examId, isNewAttempt, enqueueSnackbar, isAdmin, activateSecurityMode, navigate]);

  // Handle fullscreen exit events
  // const handleFullscreenExit = useCallback((exitData) => {
  //   // Record fullscreen exit
  //   setFullscreenExits(prev => [...prev, exitData]);
    
  //   // Send security event to server using our utility
  //   securityUtils.reportFullscreenExit(examId, exitData.warningCount);
    
  //   // Show a warning to the user
  //   enqueueSnackbar(
  //     exitData.warningCount >= 3 
  //       ? '⚠️ SEVERE WARNING: Multiple fullscreen exits detected! This incident will be reported.' 
  //       : '⚠️ Warning: Exiting fullscreen is not allowed during the exam.',
  //     {
  //       variant: exitData.warningCount >= 3 ? 'error' : 'warning',
  //       anchorOrigin: { vertical: 'top', horizontal: 'center' },
  //       autoHideDuration: exitData.warningCount >= 3 ? 8000 : 5000
  //     }
  //   );
    
  //   // Auto-submit after too many warnings using our utility
  //   if (securityUtils.shouldAutoSubmit(exitData.warningCount)) {
  //     enqueueSnackbar('Multiple security violations detected. Exam will be submitted automatically.', {
  //       variant: 'error',
  //       anchorOrigin: { vertical: 'bottom', horizontal: 'center' }
  //     });
      
  //     // Submit after 3 seconds to allow user to read message
  //     setTimeout(() => {
  //       handleCompleteExam(true);
  //     }, 3000);
  //   }
  // }, [examId, enqueueSnackbar]);

  // Fetch question data
  const fetchQuestion = async (pageNumber) => {
    try {
      setLoading(true);
      console.log('Fetching question:', pageNumber);
      const response = await examAttendanceApi.fetchExamQuestions(examId, pageNumber, 1, isNewAttempt);
      console.log('Question response:', response);
      
      if (!response || !response.data) {
        throw new Error('No response from question API');
      }

      setCurrentQuestion(response.data);
      setCurrentPage(pageNumber);
      
      // Set selected answer if it exists //
      if (response.data.userAnswer) {
        setSelectedAnswer(response.data.userAnswer);
      } else {
        setSelectedAnswer('');
      }
    } catch (error) {
      console.error('Error fetching question:', error);
      enqueueSnackbar('Failed to load question. Please try again.', {
        variant: 'error',
        anchorOrigin: { vertical: 'top', horizontal: 'center' }
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle answer change
  const handleAnswerChange = (event) => {
    setSelectedAnswer(event.target.value);
  };

  // Handle answer submission
  const handleAnswerSubmit = async () => {
    if (!selectedAnswer) {
      enqueueSnackbar('Please select an answer before submitting.', {
        variant: 'warning',
        anchorOrigin: { vertical: 'top', horizontal: 'center' }
      });
      return;
    }

    try {
      setSubmitting(true);
      console.log('Submitting answer:', selectedAnswer);
      await examAttendanceApi.submitAnswer(examId, currentQuestion._id, selectedAnswer, isNewAttempt);
      
      if (currentPage < examStatus.totalPages) {
        await fetchQuestion(currentPage + 1);
      } else {
        handleCompleteExam();
      }
    } catch (error) {
      console.error('Error submitting answer:', error);
      enqueueSnackbar('Failed to submit answer. Please try again.', {
        variant: 'error',
        anchorOrigin: { vertical: 'top', horizontal: 'center' }
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Handle previous question
  const handlePrevQuestion = () => {
    if (currentPage > 1) {
      fetchQuestion(currentPage - 1);
    }
  };

  // Handle exam completion
  const handleCompleteExam = async (isSecurityViolation = false) => {
    try {
      setSubmitting(true);
      setExamSubmitted(true);
      
      // Deactivate fullscreen and security mode
      setFullscreenActive(false);
      
      if (!isAdmin) {
        deactivateSecurityMode();
      }

      console.log('Completing exam...');
      const response = await examAttendanceApi.completeExam(examId, isNewAttempt);
      console.log('Exam completion response:', response);
      setExamResult(response);
      
      // Dispatch event to notify other components
      document.dispatchEvent(new CustomEvent('examSubmitted', { 
        detail: { submitted: true, examId: examId }
      }));
      
      enqueueSnackbar(
        isSecurityViolation ? 'Exam submitted due to security violations.' : 'Exam submitted successfully!',
        {
          variant: isSecurityViolation ? 'warning' : 'success',
          anchorOrigin: { vertical: 'top', horizontal: 'center' }
        }
      );
    } catch (error) {
      console.error('Error completing exam:', error);
      setExamSubmitted(false);
      enqueueSnackbar('Failed to complete exam. Please try again.', {
        variant: 'error',
        anchorOrigin: { vertical: 'top', horizontal: 'center' }
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Enhanced session conflict handlers
  const handleContinueExistingSession = async () => {
    console.log('🔄 [ENHANCED] User chose to continue existing session');
    
    await handleContinueExisting(
      // On success
      (data) => {
        console.log('✅ [ENHANCED] Continue session successful, refreshing exam data');
        // Refresh the page to load the continued session
        window.location.reload();
      },
      // On error
      (error) => {
        console.error('❌ [ENHANCED] Continue session failed:', error);
        enqueueSnackbar(`Failed to continue session: ${error?.message || 'Unknown error'}`, {
          variant: 'error',
          anchorOrigin: { vertical: 'top', horizontal: 'center' }
        });
      }
    );
  };

  const handleStartNewSession = async () => {
    console.log('🆕 [ENHANCED] User chose to start new session');
    
    await handleStartNew(
      // On success
      (data) => {
        console.log('✅ [ENHANCED] New session successful, refreshing exam data');
        // Refresh the page to load the new session
        window.location.reload();
      },
      // On error
      (error) => {
        console.error('❌ [ENHANCED] New session failed:', error);
        enqueueSnackbar(`Failed to start new session: ${error?.message || 'Unknown error'}`, {
          variant: 'error',
          anchorOrigin: { vertical: 'top', horizontal: 'center' }
        });
      }
    );
  };

  // Handle escape key press
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleCompleteExam(true);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Render loading state
  if (loading && !currentQuestion && !examResult && !maxAttemptsReached) {
    return (
      <Container sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress size={60} sx={{ color: '#1a237e' }} />
        <Typography variant="h6" sx={{ color: '#1a237e', fontWeight: 500, ml: 2 }}>
          Loading Exam...
        </Typography>
      </Container>
    );
  }

  // Render max attempts reached view
  if (maxAttemptsReached) {
    return (
      <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
        <Paper elevation={3} sx={{ p: 4 }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Error color="error" sx={{ fontSize: 60, mb: 2 }} />
            <Typography variant="h4" gutterBottom color="error">
              Maximum Attempts Reached
            </Typography>
            <Typography variant="body1" gutterBottom>
              You have reached the maximum number of attempts for this exam.
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'center' }}>
            <Button
              variant="contained"
              color="primary"
              onClick={() => navigate('/available-exams')}
              startIcon={<ArrowBack />}
            >
              Back to Exams
            </Button>
          </Box>
        </Paper>
      </Container>
    );
  }

  // Render exam result view
  if (examResult) {
    // Calculate if user passed
    const passed = examResult.score >= examResult.passingScore;
    
    return (
      <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
        <Paper elevation={3} sx={{ p: 4 }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Done color={passed ? "success" : "action"} sx={{ fontSize: 60, mb: 2 }} />
            <Typography variant="h4" gutterBottom color="primary">
              Exam Completed
            </Typography>
            <Typography variant="h6" gutterBottom sx={{
              color: passed ? 'success.main' : 'text.secondary',
              fontWeight: 'bold'
            }}>
              {passed ? 'Exam Passed!' : 'Exam Not Passed'}
            </Typography>
            <Typography variant="h6" gutterBottom>
              Score: {examResult.score} / {examResult.totalQuestions} 
              ({Math.round((examResult.score / examResult.totalQuestions) * 100)}%)
            </Typography>
            <Typography variant="body1" gutterBottom>
              Time Taken: {formatTime(examResult.timeTaken)}
            </Typography>
            <Typography variant="body2" sx={{ mt: 1 }}>
              Passing Score: {examResult.passingScore}%
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.5 }}>
              Attempt: {examResult.attemptCount} of {examResult.maxAttempts}
            </Typography>
          </Box>
          
          {passed && examResult.certificateId && (
            <Box sx={{ textAlign: 'center', mb: 3, p: 2, bgcolor: 'success.light', borderRadius: 1 }}>
              <Typography variant="h6" sx={{ color: 'success.dark', mb: 1 }}>
                Congratulations!
              </Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>
                You have successfully passed this exam and earned a certificate.
              </Typography>
              <Button
                variant="contained"
                color="success"
                onClick={() => window.open../../api/certificates/${examResult.certificateId}`, '_blank')}
              >
                View Certificate
              </Button>
            </Box>
          )}
          
          {!passed && examResult.remainingAttempts > 0 && (
            <Box sx={{ textAlign: 'center', mb: 3, p: 2, bgcolor: 'info.light', borderRadius: 1 }}>
              <Typography variant="body1" sx={{ mb: 2 }}>
                You can try again. Remaining attempts: {examResult.remainingAttempts}
              </Typography>
              <Button
                variant="contained"
                color="info"
                onClick={() => navigate(`/exams/attend/${examId}?newAttempt=true`)}
              >
                Try Again
              </Button>
            </Box>
          )}
          
          <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2 }}>
            <Button
              variant="outlined"
              onClick={() => navigate('/available-exams')}
              startIcon={<ArrowBack />}
            >
              Back to Exams
            </Button>
            <Button
              variant="contained"
              color="primary"
              onClick={() => navigate(`/exam-results/${examId}`)}
              startIcon={<History />}
            >
              View Detailed Results
            </Button>
          </Box>
        </Paper>
      </Container>
    );
  }

  // Render exam interface
  if (!currentQuestion) return null;

  // Wrap the exam content with FullscreenManager
  return (
    <FullscreenManager 
      active={fullscreenActive && !isAdmin && !examSubmitted}
      onFullscreenExit={handleFullscreenExit}
    >
      <Box sx={{ 
        minHeight: '100vh', 
        bgcolor: '#f8fafc',
        py: 4,
        backgroundImage: 'linear-gradient(to bottom right, #e8eaf6 0%, #f8fafc 100%)'
      }}>
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
          <Paper elevation={3} sx={{ p: 4, mb: 4 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Typography variant="h5" color="primary">
                Question {currentPage} of {examStatus.totalPages}
              </Typography>
              <Chip
                icon={<AccessTime />}
                label={`Time Remaining: ${formatTime(timeRemaining)}`}
                color="primary"
                variant="outlined"
              />
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={calculateProgress()} 
              sx={{ height: 8, borderRadius: 4, mb: 3 }}
            />
          </Paper>

          <Card sx={{ mb: 4 }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 3, lineHeight: 1.5 }}>
                {currentQuestion.text}
              </Typography>
              <FormControl component="fieldset" sx={{ width: '100%' }}>
                <RadioGroup
                  value={selectedAnswer}
                  onChange={handleAnswerChange}
                  sx={{ mt: 2 }}
                >
                  {currentQuestion.options &&
                    currentQuestion.options.map((option, index) => (
                      <FormControlLabel
                        key={index}
                        value={option}
                        control={
                          <Radio 
                            sx={{
                              '&.Mui-checked': {
                                color: '#1a237e'
                              }
                            }}
                          />
                        }
                        label={option}
                        sx={{
                          mb: 2,
                          p: 2,
                          width: '100%',
                          borderRadius: 2,
                          border: '1px solid #e0e0e0',
                          transition: 'all 0.2s ease',
                          bgcolor: selectedAnswer === option ? '#e8eaf6' : '#ffffff',
                          '&:hover': {
                            bgcolor: '#f5f5f5',
                            transform: 'translateY(-2px)',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
                          }
                        }}
                      />
                    ))}
                </RadioGroup>
              </FormControl>
            </CardContent>
          </Card>

          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
            <Button
              variant="outlined"
              onClick={handlePrevQuestion}
              disabled={currentPage === 1 || submitting}
              startIcon={<ArrowBack />}
            >
              Previous
            </Button>
            <Button
              variant="contained"
              color="primary"
              onClick={handleAnswerSubmit}
              disabled={!selectedAnswer || submitting}
              endIcon={<ArrowForward />}
            >
              {currentPage === examStatus.totalPages ? 'Complete Exam' : 'Next'}
            </Button>
          </Box>
        </Container>
      </Box>

      {/* Enhanced Session Conflict Modal */}
      <SessionConflictModal
        isOpen={isConflictModalOpen}
        onContinueExisting={handleContinueExistingSession}
        onStartNew={handleStartNewSession}
      />
    </FullscreenManager>
  );
};

export default withExamSecurity(AttendExam);

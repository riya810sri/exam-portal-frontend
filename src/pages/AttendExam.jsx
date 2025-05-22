import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import examAttendanceApi from '../api/examAttendanceApi';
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
import { apiRequest } from '../config/api';
import { EndPOINTS } from '../config/endpoints';

const AttendExam = ({ isAdmin: securityIsAdmin, activateSecurityMode, deactivateSecurityMode }) => {
  const { examId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { enqueueSnackbar } = useSnackbar();
  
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
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [maxAttemptsReached, setMaxAttemptsReached] = useState(false);
  const [attemptHistory, setAttemptHistory] = useState([]);
  const [examResult, setExamResult] = useState(null);
  
  // Get user info and determine admin status
  const user = JSON.parse(localStorage.getItem("user"));
  const isAdmin = securityIsAdmin ?? user?.role === "admin";
  
  // Activate security mode when exam starts
  useEffect(() => {
    if (!isAdmin && examId && !maxAttemptsReached && !examResult) {
      activateSecurityMode();
    }
    return () => {
      if (!isAdmin) {
        deactivateSecurityMode();
      }
    };
  }, [isAdmin, examId, maxAttemptsReached, examResult, activateSecurityMode, deactivateSecurityMode]);
  
  // Fetch exam data
  const fetchExamData = useCallback(async () => {
    try {
      setLoading(true);
      console.log('Fetching exam data with isNewAttempt:', isNewAttempt);
      
      // Use the enhanced examAttendanceApi service for consistent error handling
      // This will automatically handle canceling in-progress attempts when isNewAttempt=true
      const response = await examAttendanceApi.getExamDetails(examId, isNewAttempt);
      
      if (response.data) {
        setExamStatus(response.data);
        await fetchQuestion(currentPage);
      }
    } catch (error) {
      console.error('Error fetching exam data:', error);
      
      // Enhanced error handling for maximum attempts
      if (error.response?.data?.maxAttemptsReached || 
          (error.response?.data?.message && error.response.data.message.toLowerCase().includes('maximum attempts')) ||
          (error.message && error.message.toLowerCase().includes('maximum attempts'))) {
        setMaxAttemptsReached(true);
        
        // Try to fetch attempt history when max attempts reached
        try {
          const historyResponse = await examAttendanceApi.getAttemptHistory(examId);
          if (historyResponse.data) {
            setAttemptHistory(historyResponse.data);
          }
        } catch (historyError) {
          console.error('Error fetching attempt history:', historyError);
        }
      } else if (error.response?.data?.error === 'DuplicateKeyError') {
        // Special handling for duplicate key errors
        console.error('DuplicateKeyError detected, attempting recovery...');
        
        try {
          // Attempt to cancel any in-progress attempts and retry
          await examAttendanceApi.cancelInProgressAttempt(examId);
          
          // If this was supposed to be a new attempt, initialize it
          if (isNewAttempt) {
            await examAttendanceApi.startNewAttempt(examId);
          }
          
          // Try again after cleanup
          const retryResponse = await examAttendanceApi.getExamDetails(examId, false);
          if (retryResponse.data) {
            setExamStatus(retryResponse.data);
            await fetchQuestion(currentPage);
          }
        } catch (retryError) {
          console.error('Recovery attempt failed:', retryError);
          enqueueSnackbar('Failed to start exam. Please try again later.', {
            variant: 'error',
            anchorOrigin: {
              vertical: 'top',
              horizontal: 'center',
            }
          });
        }
      } else {
        // For other errors
        enqueueSnackbar(error.response?.data?.message || 'Failed to fetch exam details', {
          variant: 'error',
          anchorOrigin: {
            vertical: 'top',
            horizontal: 'center',
          }
        });
      }
    } finally {
      setLoading(false);
    }
  }, [examId, currentPage, isNewAttempt, enqueueSnackbar]);
  
  // Fetch exam data and check for max attempts on component mount
  useEffect(() => {
    fetchExamData();
  }, [examId]);
  
  // Set up timer to update remaining time
  useEffect(() => {
    if (examStatus && !examStatus.completed && timeRemaining > 0) {
      const timer = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            handleCompleteExam();
            return 0;
          }
          return prev - 1;
        });
      }, 60000); // Update every minute
      
      return () => clearInterval(timer);
    }
  }, [examStatus, timeRemaining]);
  
  // Fetch question based on page number
  const fetchQuestion = async (pageNumber) => {
    try {
      setLoading(true);
      const sessionId = localStorage.getItem('sessionId'); // Using sessionId instead of examSessionId
      
      if (!sessionId) {
        enqueueSnackbar('Session expired. Please login again to continue.', {
          variant: 'error',
          anchorOrigin: { vertical: 'top', horizontal: 'center' }
        });
        setLoading(false);
        return;
      }
      
      // Use examAttendanceApi for consistency - pass isNewAttempt flag
      const response = await examAttendanceApi.getExamQuestion(examId, pageNumber, isNewAttempt);
      
      // Standardized check for max attempts
      if (response && (
        response.maxAttemptsReached === true || 
        (response.message && response.message.toLowerCase().includes("maximum attempts")) ||
        (response.error && response.error.toLowerCase().includes("maximum attempts"))
      )) {
        console.log('Maximum attempts detected in question fetch', response);
        setMaxAttemptsReached(true);
        setAttemptHistory(response.attendanceHistory || response.attempts || []);
        setLoading(false);
        return;
      }
      
      if (response.data) {
        setCurrentQuestion(response.data);
        setSelectedAnswer('');
        setCurrentPage(pageNumber);
        
        // If the question is already answered, set the selected answer
        if (response.data.userAnswer) {
          setSelectedAnswer(response.data.userAnswer);
        }
        
        // Update timer if provided
        if (response.data.remainingTime) {
          setTimeRemaining(response.data.remainingTime);
        }
      } else {
        enqueueSnackbar('Failed to load question', {
          variant: 'error',
          anchorOrigin: { vertical: 'top', horizontal: 'center' }
        });
      }
    } catch (error) {
      console.error('Error fetching question:', error);
      
      // Check for max attempts in error response
      if (error.response && error.response.data) {
        const responseData = error.response.data;
        if (
          responseData.maxAttemptsReached === true || 
          (responseData.message && responseData.message.toLowerCase().includes("maximum attempts")) ||
          (responseData.error && responseData.error.toLowerCase().includes("maximum attempts"))
        ) {
          console.log('Maximum attempts detected in error response during question fetch', responseData);
          setMaxAttemptsReached(true);
          setAttemptHistory(responseData.attendanceHistory || responseData.attempts || []);
          setLoading(false);
          return;
        }
      }
      
      enqueueSnackbar('An error occurred while loading the question', {
        variant: 'error',
        anchorOrigin: { vertical: 'top', horizontal: 'center' }
      });
    } finally {
      setLoading(false);
    }
  };
  
  // Handle answer selection
  const handleAnswerChange = (event) => {
    setSelectedAnswer(event.target.value);
  };
  
  // Submit answer and navigate to next question
  const handleAnswerSubmit = async () => {
    if (!selectedAnswer) {
      enqueueSnackbar('Please select an answer before proceeding.', {
        variant: 'warning',
        anchorOrigin: { vertical: 'top', horizontal: 'center' }
      });
      return;
    }
    
    try {
      setSubmitting(true);
      console.log(`Submitting answer with isNewAttempt: ${isNewAttempt}`);
      
      // Use our updated API function that properly handles newAttempt parameter
      const response = await examAttendanceApi.submitAnswer(
        examId,
        currentQuestion._id,
        selectedAnswer,
        isNewAttempt
      );
      
      console.log('Answer submission response:', response);
      
      // Navigate to next question
      if (currentPage < examStatus.totalPages) {
        fetchQuestion(currentPage + 1);
      }
    } catch (err) {
      console.error('Error submitting answer:', err);
      enqueueSnackbar('Failed to submit answer. Please try again.', {
        variant: 'error',
        anchorOrigin: { vertical: 'top', horizontal: 'center' }
      });
    } finally {
      setSubmitting(false);
    }
  };
  
  // Navigate to previous question
  const handlePrevQuestion = () => {
    if (currentPage > 1) {
      fetchQuestion(currentPage - 1);
    }
  };
  
  // Complete the exam
  const handleCompleteExam = async () => {
    try {
      setSubmitting(true);
      console.log(`Completing exam with ID: ${examId}, isNewAttempt: ${isNewAttempt}`);
      
      // Use examAttendanceApi for consistent error handling and proper newAttempt parameter
      const response = await examAttendanceApi.completeExam(examId, isNewAttempt);
      
      console.log('Exam completion response:', response);
      
      if (response) {
        // Exit full-screen mode when exam is completed
        if (!isAdmin) {
          deactivateSecurityMode();
        }
        
        // Navigate to results page immediately after completion
        navigate(`/exam-results/${examId}${isNewAttempt ? '?newAttempt=true' : ''}`);
      }
    } catch (err) {
      console.error('Error completing exam:', err);
      enqueueSnackbar('Failed to complete exam. Please try again.', {
        variant: 'error',
        anchorOrigin: { vertical: 'top', horizontal: 'center' }
      });
    } finally {
      setSubmitting(false);
    }
  };
  
  // Delete exam when max attempts reached
  const deleteExamOnMaxAttempts = useCallback(async () => {
    try {
      if (!maxAttemptsReached) return;
      
      // Get sessionId from localStorage
      const sessionId = localStorage.getItem('sessionId');
      
      if (!sessionId) {
        return;
      }
      
      console.log('Deleting exam due to maximum attempts reached:', examId);
      
      const response = await apiRequest(
        EndPOINTS.deleteExam(examId),
        null, 
        {
          headers: {
            'Authorization': sessionId,
            'Content-Type': 'application/json'
          }
        }
      );
      
      console.log('Exam deletion response:', response);
      
      enqueueSnackbar('Exam was automatically deleted after maximum attempts reached.', {
        variant: 'info',
        anchorOrigin: { vertical: 'top', horizontal: 'center' }
      });
      
    } catch (err) {
      console.error('Error deleting exam after max attempts:', err);
    }
  }, [examId, maxAttemptsReached, enqueueSnackbar]);
  
  // Trigger exam deletion when max attempts are detected
  useEffect(() => {
    if (maxAttemptsReached) {
      deleteExamOnMaxAttempts();
    }
  }, [maxAttemptsReached, deleteExamOnMaxAttempts]);
  
  // Format score as percentage
  const formatScore = (score, total) => {
    if (!total) return "0%";
    return `${Math.round((score / total) * 100)}%`;
  };
  
  // Format time display (minutes)
  const formatTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    
    return `${hours > 0 ? hours + 'h ' : ''}${mins}m`;
  };
  
  // Calculate progress percentage
  const calculateProgress = () => {
    return (currentPage / examStatus.totalPages) * 100;
  };
  
  // Render maximum attempts reached view
  const renderMaxAttemptsReachedView = () => {
    return (
      <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
        <Paper elevation={3} sx={{ p: 4 }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Error color="error" sx={{ fontSize: 60, mb: 2 }} />
            <Typography variant="h4" gutterBottom color="error">
              Maximum Attempts Reached
            </Typography>
            <Typography variant="body1" gutterBottom>
              You have already taken this exam 2 times, which is the maximum allowed.
            </Typography>
          </Box>
          
          <Box sx={{ mb: 4 }}>
            <Typography variant="h6" gutterBottom>
              Your Previous Attempts:
            </Typography>
            
            {attemptHistory.length > 0 ? (
              <List sx={{ bgcolor: 'background.paper', borderRadius: 1 }}>
                {attemptHistory.map((attempt, index) => (
                  <React.Fragment key={attempt._id || index}>
                    <ListItem>
                      <ListItemText
                        primary={`Attempt ${attempt.attemptNumber}`}
                        secondary={
                          <>
                            <Typography variant="body2" component="span">
                              Score: {formatScore(attempt.score, attempt.totalQuestions)}
                            </Typography>
                            <br />
                            <Typography variant="body2" component="span">
                              Status: {attempt.status}
                            </Typography>
                          </>
                        }
                      />
                    </ListItem>
                    {index < attemptHistory.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </List>
            ) : (
              <Typography color="text.secondary">No attempt history available.</Typography>
            )}
          </Box>
          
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
  };
  
  // Render result view
  const renderResultView = () => {
    if (!examResult) return null;
    
    const passPercent = (examResult.score / examResult.totalQuestions) * 100;
    
    return (
      <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
        <Paper elevation={3} sx={{ p: 4 }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Typography variant="h4" gutterBottom>
              Exam Completed
            </Typography>
            <Typography variant="h5" gutterBottom>
              {examResult.examTitle}
            </Typography>
          </Box>
          
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            flexDirection: 'column',
            mb: 4 
          }}>
            <Typography variant="h3" color={examResult.passed ? 'success.main' : 'error.main'} gutterBottom>
              {Math.round(passPercent)}%
            </Typography>
            
            <Chip 
              label={examResult.passed ? 'PASSED' : 'FAILED'} 
              color={examResult.passed ? 'success' : 'error'} 
              sx={{ fontSize: '1rem', py: 1, px: 2 }}
            />
            
            <Typography variant="body1" sx={{ mt: 2 }}>
              You answered {examResult.score} out of {examResult.totalQuestions} questions correctly.
            </Typography>
            
            <Typography variant="body2" sx={{ mt: 1 }}>
              Time taken: {formatTime(examResult.timeTaken)}
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
            <Button 
              variant="contained" 
              color="primary" 
              onClick={() => navigate(`/exam-results/${examId}`)}
              startIcon={<ArrowForward />}
            >
              View Detailed Results
            </Button>
          </Box>
        </Paper>
      </Container>
    );
  };
  
  // Render exam interface
  const renderExamInterface = () => {
    if (!currentQuestion) return null;

    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Paper 
          elevation={3} 
          sx={{ 
            p: { xs: 2, md: 4 },
            borderRadius: 2,
            background: 'linear-gradient(to right bottom, #ffffff, #fafafa)',
            boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
          }}
        >
          {/* Exam header */}
          <Box sx={{ mb: 4 }}>
            <Typography 
              variant="h4" 
              gutterBottom
              sx={{ 
                fontWeight: 600,
                color: '#1a237e',
                mb: 3
              }}
            >
              {examStatus?.title || 'Exam'}
            </Typography>

            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                mb: 3,
                gap: 2
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  bgcolor: '#f3f4f6',
                  p: 1.5,
                  borderRadius: 2,
                  border: '1px solid #e0e0e0'
                }}
              >
                <AccessTime sx={{ color: '#5c6bc0', mr: 1 }} />
                <Typography 
                  variant="h6" 
                  sx={{ 
                    color: '#1a237e',
                    fontWeight: 500,
                    fontSize: '1.1rem'
                  }}
                >
                  Time Remaining: {formatTime(timeRemaining)}
                </Typography>
              </Box>

              <Chip
                label={`Question ${currentPage} of ${examStatus?.totalPages || 0}`}
                sx={{
                  bgcolor: '#1a237e',
                  color: 'white',
                  fontSize: '1rem',
                  py: 2,
                  px: 1,
                  '& .MuiChip-label': {
                    px: 2
                  }
                }}
              />
            </Box>

            <LinearProgress
              variant="determinate"
              value={calculateProgress()}
              sx={{
                height: 12,
                borderRadius: 6,
                bgcolor: '#e3f2fd',
                '& .MuiLinearProgress-bar': {
                  bgcolor: '#1a237e',
                  borderRadius: 6
                }
              }}
            />
          </Box>

          {/* Question */}
          <Box sx={{ mb: 5 }}>
            <Card 
              variant="outlined" 
              sx={{ 
                mb: 4,
                borderRadius: 2,
                border: '1px solid #e0e0e0',
                boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
                bgcolor: '#f8f9fa'
              }}
            >
              <CardContent sx={{ p: 3 }}>
                <Typography 
                  variant="h5" 
                  sx={{
                    color: '#1a237e',
                    fontWeight: 500,
                    lineHeight: 1.5
                  }}
                >
                  Question {currentPage}: {currentQuestion.text}
                </Typography>
              </CardContent>
            </Card>

            <FormControl component="fieldset" sx={{ width: '100%' }}>
              <FormLabel 
                component="legend"
                sx={{
                  color: '#1a237e',
                  fontSize: '1.1rem',
                  fontWeight: 500,
                  mb: 2
                }}
              >
                Select your answer:
              </FormLabel>
              <RadioGroup
                name="answer-options"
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
          </Box>

          {/* Navigation buttons */}
          <Box 
            sx={{ 
              display: 'flex', 
              justifyContent: 'space-between',
              gap: 2,
              mt: 4
            }}
          >
            <Button
              variant="outlined"
              onClick={handlePrevQuestion}
              startIcon={<ArrowBack />}
              disabled={currentPage === 1 || submitting}
              sx={{
                borderRadius: 2,
                px: 4,
                py: 1.5,
                borderColor: '#1a237e',
                color: '#1a237e',
                '&:hover': {
                  borderColor: '#1a237e',
                  bgcolor: '#e8eaf6'
                }
              }}
            >
              Previous
            </Button>

            {currentPage < (examStatus?.totalPages || 0) ? (
              <Button
                variant="contained"
                onClick={handleAnswerSubmit}
                endIcon={<ArrowForward />}
                disabled={!selectedAnswer || submitting}
                sx={{
                  borderRadius: 2,
                  px: 4,
                  py: 1.5,
                  bgcolor: '#1a237e',
                  '&:hover': {
                    bgcolor: '#283593'
                  },
                  '&.Mui-disabled': {
                    bgcolor: '#e0e0e0'
                  }
                }}
              >
                {submitting ? 'Saving...' : 'Submit Answer'}
              </Button>
            ) : (
              <Button
                variant="contained"
                onClick={handleCompleteExam}
                endIcon={<Done />}
                disabled={submitting}
                sx={{
                  borderRadius: 2,
                  px: 4,
                  py: 1.5,
                  bgcolor: '#2e7d32',
                  '&:hover': {
                    bgcolor: '#1b5e20'
                  }
                }}
              >
                {submitting ? 'Submitting...' : 'Complete Exam'}
              </Button>
            )}
          </Box>
        </Paper>
      </Container>
    );
  };

  if (loading && !currentQuestion && !examResult && !maxAttemptsReached) {
    return (
      <Container 
        sx={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          height: '80vh',
          flexDirection: 'column',
          gap: 3
        }}
      >
        <CircularProgress 
          size={60} 
          sx={{ 
            color: '#1a237e'
          }} 
        />
        <Typography 
          variant="h6" 
          sx={{ 
            color: '#1a237e',
            fontWeight: 500
          }}
        >
          Loading Exam...
        </Typography>
      </Container>
    );
  }
  
  return (
    <Box sx={{ 
      minHeight: '100vh', 
      bgcolor: '#f8fafc',
      py: 4,
      backgroundImage: 'linear-gradient(to bottom right, #e8eaf6 0%, #f8fafc 100%)'
    }}>
      {maxAttemptsReached ? renderMaxAttemptsReachedView() :
        examStatus?.completed ? renderResultView() : renderExamInterface()}
    </Box>
  );
};

export default withExamSecurity(AttendExam);
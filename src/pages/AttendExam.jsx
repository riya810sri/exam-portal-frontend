import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import examAttendanceApi from '../api/examAttendanceApi';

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

const AttendExam = () => {
  const { examId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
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
  const [error, setError] = useState('');
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [examResult, setExamResult] = useState(null);
  const [maxAttemptsReached, setMaxAttemptsReached] = useState(false);
  const [attemptHistory, setAttemptHistory] = useState([]);
  
  // Fetch exam data
  const fetchExamData = useCallback(async () => {
    try {
      setLoading(true);
      const examId = params.examId;
      
      // Use examAttendanceApi for consistent error handling
      const response = await examAttendanceApi.getExamDetails(examId);
      
      if (response.data) {
        setExam(response.data);
        await fetchQuestion(response.data);
      }
      setLoading(false);
    } catch (error) {
      setLoading(false);
      
      // Enhanced error handling for maximum attempts
      if (error.response?.data?.maxAttemptsReached || 
          (error.response?.data?.message && error.response.data.message.toLowerCase().includes('maximum attempts')) ||
          (error.message && error.message.toLowerCase().includes('maximum attempts'))) {
        console.log('Maximum attempts reached');
        setMaxAttemptsReached(true);
        
        // Try to fetch attempt history when max attempts reached
        try {
          const historyResponse = await examAttendanceApi.getAttemptHistory(params.examId);
          if (historyResponse.data) {
            setAttemptHistory(historyResponse.data);
          }
        } catch (historyError) {
          console.error('Error fetching attempt history:', historyError);
        }
      } else {
        // For other errors
        toast.error(error.response?.data?.message || 'Failed to fetch exam details');
        console.error('Error fetching exam data:', error);
      }
    }
  }, [params.examId, fetchQuestion]);
  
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
      const sessionId = localStorage.getItem('examSessionId');
      
      if (!sessionId) {
        setError('Session expired. Please login again to continue.');
        setLoading(false);
        return;
      }
      
      // Use examAttendanceApi for consistency
      const response = await examAttendanceApi.getExamQuestion(examId, pageNumber);
      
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
        setError('Failed to load question');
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
      
      setError('An error occurred while loading the question');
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
      setError('Please select an answer before proceeding.');
      return;
    }
    
    try {
      setSubmitting(true);
      
      // Get sessionId from localStorage
      const sessionId = localStorage.getItem('sessionId');
      
      if (!sessionId) {
        setError('You must be logged in to submit answers');
        setSubmitting(false);
        return;
      }
      
      // Prepare request data and headers
      const requestData = {
        questionId: currentQuestion._id,
        selectedAnswer: selectedAnswer,
        // Include newAttempt flag if this is a second attempt
        ...(isNewAttempt && { newAttempt: true })
      };
      
      console.log('Submitting answer:', requestData);
      
      const response = await apiRequest(
        EndPOINTS.answerSubmit(examId),
        requestData,
        {
          headers: {
            'Authorization': sessionId,
            'Content-Type': 'application/json'
          }
        }
      );
      
      console.log('Answer submission response:', response);
      
      // Clear any error
      setError('');
      
      // Navigate to next question
      if (currentPage < examStatus.totalPages) {
        fetchQuestion(currentPage + 1);
      }
    } catch (err) {
      console.error('Error submitting answer:', err);
      setError('Failed to submit answer. Please try again.');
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
      
      // Get sessionId from localStorage
      const sessionId = localStorage.getItem('sessionId');
      
      if (!sessionId) {
        setSubmitting(false);
        return;
      }
      
      console.log('Completing exam with ID:', examId);
      
      const requestData = isNewAttempt ? { newAttempt: true } : {};
      
      const response = await apiRequest(
        EndPOINTS.completeExam(examId),
        requestData, 
        {
          headers: {
            'Authorization': sessionId,
            'Content-Type': 'application/json'
          }
        }
      );
      
      console.log('Exam completion response:', response);
      
      if (response) {
        alert('Exam completed successfully!');
        // Navigate to results page immediately after completion
        navigate(`/exam-results/${examId}`);
      }
    } catch (err) {
      console.error('Error completing exam:', err);
    } finally {
      setSubmitting(false);
    }
  };
  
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
      <Container maxWidth="md" sx={{ mt: 2, mb: 4 }}>
        <Paper elevation={3} sx={{ p: { xs: 2, md: 4 } }}>
          {/* Exam header */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="h5" gutterBottom>
              {examStatus?.title || 'Exam'}
            </Typography>

            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                mb: 2
              }}
            >
              <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center' }}>
                <AccessTime fontSize="small" sx={{ mr: 0.5 }} />
                Time Remaining: {formatTime(timeRemaining)}
              </Typography>

              <Chip
                label={`Question ${currentPage} of ${examStatus?.totalPages || 0}`}
                variant="outlined"
                size="small"
              />
            </Box>

            <LinearProgress
              variant="determinate"
              value={calculateProgress()}
              sx={{ height: 10, borderRadius: 5 }}
            />
          </Box>

          {/* Question */}
          <Box sx={{ mb: 4 }}>
            <Card variant="outlined" sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Question {currentPage}: {currentQuestion.text}
                </Typography>
              </CardContent>
            </Card>

            <FormControl component="fieldset" sx={{ width: '100%' }}>
              <FormLabel component="legend">Select your answer:</FormLabel>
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
                      control={<Radio />}
                      label={option}
                      sx={{
                        mb: 1,
                        p: 1,
                        border: '1px solid #eee',
                        borderRadius: 1,
                        '&:hover': {
                          backgroundColor: 'rgba(0, 0, 0, 0.04)'
                        }
                      }}
                    />
                  ))}
              </RadioGroup>
            </FormControl>
          </Box>

          {/* Navigation buttons */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Button
              variant="outlined"
              onClick={handlePrevQuestion}
              startIcon={<ArrowBack />}
              disabled={currentPage === 1 || submitting}
            >
              Previous
            </Button>

            {currentPage < (examStatus?.totalPages || 0) ? (
              <Button
                variant="contained"
                color="primary"
                onClick={handleAnswerSubmit}
                endIcon={<ArrowForward />}
                disabled={!selectedAnswer || submitting}
              >
                {submitting ? 'Saving...' : 'Submit Question'}
              </Button>
            ) : (
              <Button
                variant="contained"
                color="success"
                onClick={handleCompleteExam}
                endIcon={<Done />}
                disabled={submitting}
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
      <Container sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress size={60} />
      </Container>
    );
  }
  
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f5f5f5', py: 4 }}>
      {maxAttemptsReached ? renderMaxAttemptsReachedView() :
        examStatus?.completed ? renderResultView() : renderExamInterface()}
    </Box>
  );
};

export default AttendExam;
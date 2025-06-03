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

const AttendExam = ({ isAdmin: securityIsAdmin, activateSecurityMode, deactivateSecurityMode, examSubmitted: propExamSubmitted }) => {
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
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [maxAttemptsReached, setMaxAttemptsReached] = useState(false);
  const [attemptHistory, setAttemptHistory] = useState([]);
  const [examResult, setExamResult] = useState(null);
  
  // Get user info and determine admin status
  const user = JSON.parse(localStorage.getItem("user"));
  const isAdmin = securityIsAdmin ?? user?.role === "admin";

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
        console.log('Fetching exam data for ID:', examId);
        const response = await examAttendanceApi.getExamDetails(examId, isNewAttempt);
        console.log('Exam details response:', response);
        
        if (!response || !response.data) {
          throw new Error('No response from exam details API');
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
      } catch (error) {
        console.error('Error fetching exam data:', error);
        enqueueSnackbar('Failed to load exam. Please try again.', {
          variant: 'error',
          anchorOrigin: { vertical: 'top', horizontal: 'center' }
        });
      } finally {
        setLoading(false);
      }
    };

    fetchExamData();
  }, [examId, isNewAttempt, enqueueSnackbar]);

  // Handle full-screen mode
  useEffect(() => {
    if (isAdmin || maxAttemptsReached || examResult || examSubmitted) {
      return;
    }

    const requestFullScreen = async () => {
      try {
        console.log('Requesting fullscreen mode for exam');
        const element = document.documentElement;
        
        // Try all possible fullscreen methods
        if (element.requestFullscreen) {
          await element.requestFullscreen();
        } else if (element.mozRequestFullScreen) {
          await element.mozRequestFullScreen();
        } else if (element.webkitRequestFullscreen) {
          await element.webkitRequestFullscreen();
        } else if (element.msRequestFullscreen) {
          await element.msRequestFullscreen();
        }
        
        // Check if fullscreen was actually enabled
        setTimeout(() => {
          const isFullScreen = !!(
            document.fullscreenElement ||
            document.webkitFullscreenElement ||
            document.mozFullScreenElement ||
            document.msFullscreenElement
          );
          
          if (isFullScreen) {
            console.log('Successfully entered fullscreen mode');
            enqueueSnackbar('Exam started in fullscreen mode for security purposes', {
              variant: 'info',
              anchorOrigin: { vertical: 'top', horizontal: 'center' }
            });
          } else {
            console.warn('Failed to enter fullscreen automatically, showing prompt');
            // Show a prompt for user interaction
            const userPrompt = window.confirm(
              'For security purposes, this exam must be taken in fullscreen mode. Click OK to enter fullscreen.'
            );
            
            if (userPrompt) {
              // Retry with user interaction
              if (element.requestFullscreen) {
                element.requestFullscreen();
              } else if (element.mozRequestFullScreen) {
                element.mozRequestFullScreen();
              } else if (element.webkitRequestFullscreen) {
                element.webkitRequestFullscreen();
              } else if (element.msRequestFullscreen) {
                element.msRequestFullscreen();
              }
            }
          }
        }, 500);
        
        activateSecurityMode();
      } catch (error) {
        console.error('Failed to enter full-screen mode:', error);
        enqueueSnackbar('Unable to enter full-screen mode. The exam will continue in normal mode.', {
          variant: 'warning',
          anchorOrigin: { vertical: 'top', horizontal: 'center' }
        });
        activateSecurityMode();
      }
    };

    requestFullScreen();

    return () => {
      if (!isAdmin) {
        deactivateSecurityMode();
      }
    };
  }, [isAdmin, maxAttemptsReached, examResult, examSubmitted, activateSecurityMode, deactivateSecurityMode, enqueueSnackbar]);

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
  const handleCompleteExam = async (isEscapeTriggered = false) => {
    try {
      setSubmitting(true);
      setExamSubmitted(true);
      
      if (!isAdmin) {
        deactivateSecurityMode();
        
        // Exit fullscreen mode
        try {
          console.log('Exiting fullscreen mode after exam completion');
          
          // Trigger the flag for controlled fullscreen exit
          window.autoExitFullScreenTriggered = true;
          
          // Try all possible exit methods
          if (document.exitFullscreen) {
            await document.exitFullscreen();
          } else if (document.webkitExitFullscreen) {
            await document.webkitExitFullscreen();
          } else if (document.mozCancelFullScreen) {
            await document.mozCancelFullScreen();
          } else if (document.msExitFullscreen) {
            await document.msExitFullscreen();
          }
          
          // Verify exit was successful
          setTimeout(() => {
            const isStillFullscreen = !!(
              document.fullscreenElement ||
              document.webkitFullscreenElement ||
              document.mozFullScreenElement ||
              document.msFullscreenElement
            );
            
            if (isStillFullscreen) {
              console.warn('Failed to exit fullscreen automatically, trying alternative method');
              // Force the body element to lose focus which can help exit fullscreen
              if (document.body) {
                document.body.blur();
              }
              
              // Try again
              if (document.exitFullscreen) {
                document.exitFullscreen().catch(() => {});
              } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
              } else if (document.mozCancelFullScreen) {
                document.mozCancelFullScreen();
              } else if (document.msExitFullscreen) {
                document.msExitFullscreen();
              }
            }
          }, 300);
          
          // Dispatch exam submitted event
          document.dispatchEvent(new CustomEvent('examSubmitted', { 
            detail: { submitted: true }
          }));
          
        } catch (error) {
          console.error('Error exiting full-screen:', error);
        }
      }

      console.log('Completing exam...');
      const response = await examAttendanceApi.completeExam(examId, isNewAttempt);
      console.log('Exam completion response:', response);
      setExamResult(response);
      
      enqueueSnackbar(
        isEscapeTriggered ? 'Exam submitted due to security exit.' : 'Exam submitted successfully!',
        {
          variant: isEscapeTriggered ? 'warning' : 'success',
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
    // Exit fullscreen when showing exam results
    useEffect(() => {
      const exitFullScreen = async () => {
        if (!isAdmin) {
          try {
            if (document.exitFullscreen) {
              await document.exitFullscreen();
            } else if (document.webkitExitFullscreen) {
              await document.webkitExitFullscreen();
            } else if (document.mozCancelFullScreen) {
              await document.mozCancelFullScreen();
            } else if (document.msExitFullscreen) {
              await document.msExitFullscreen();
            }
            console.log('Exited fullscreen mode after showing results');
            
            // Dispatch exam submitted event to notify other components
            document.dispatchEvent(new CustomEvent('examSubmitted', { 
              detail: { submitted: true }
            }));
            
          } catch (error) {
            console.error('Error exiting full-screen in results view:', error);
          }
        }
      };
      
      exitFullScreen();
    }, [isAdmin]);
    
    return (
      <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
        <Paper elevation={3} sx={{ p: 4 }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Done color="success" sx={{ fontSize: 60, mb: 2 }} />
            <Typography variant="h4" gutterBottom color="primary">
              Exam Completed
            </Typography>
            <Typography variant="h6" gutterBottom>
              Score: {examResult.score} / {examResult.totalQuestions}
            </Typography>
            <Typography variant="body1" gutterBottom>
              Time Taken: {formatTime(examResult.timeTaken)}
            </Typography>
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
  }

  // Render exam interface
  if (!currentQuestion) return null;

  return (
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
  );
};

export default withExamSecurity(AttendExam);
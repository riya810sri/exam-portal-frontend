import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';

import {
  Container,
  Paper,
  Typography,
  Box,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Chip,
  Button,
  CircularProgress,
  Alert,
  Tabs,
  Tab,
  Grid,
  Card,
  CardContent
} from '@mui/material';
import {
  CheckCircle,
  Cancel,
  ArrowBack,
  CalendarToday,
  AccessTime,
  Score,
  Refresh,
  EmojiEvents
} from '@mui/icons-material';
import { apiRequest } from '../config/api';
import { EndPOINTS } from '../config/endpoints';
import examAttendanceApi from '../api/examAttendanceApi';

const ExamResults = () => {
  const { examId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const queryParams = new URLSearchParams(location.search);
  const isNewAttempt = queryParams.get('newAttempt') === 'true';

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState([]);
  const [currentAttempt, setCurrentAttempt] = useState(0);

  const fetchResults = async () => {
    try {
      setLoading(true);
      const sessionId = localStorage.getItem('sessionId');

      if (!sessionId) {
        setError('You must be logged in to view results');
        setLoading(false);
        return;
      }

      if (!examId) {
        setError('Invalid exam ID.');
        setLoading(false);
        return;
      }

      try {
        // Use our API module to fetch results
        const response = await examAttendanceApi.getExamResult(examId);

        console.log('Response from backend:', response);

        if (response && response.data) {
          setResult(response.data);

          try {
            // Use our API module to fetch attempts
            const attemptsResponse = await examAttendanceApi.getExamAttempts(examId);

            if (attemptsResponse && attemptsResponse.data && 
                attemptsResponse.data.attempts && 
                Array.isArray(attemptsResponse.data.attempts)) {
              setAttempts(attemptsResponse.data.attempts);

              if (isNewAttempt && attemptsResponse.data.attempts.length > 1) {
                const maxAttemptNumber = Math.max(
                  ...attemptsResponse.data.attempts.map(a => a.attemptNumber || 0)
                );
                setCurrentAttempt(maxAttemptNumber - 1);
              }
            }
          } catch (attemptsError) {
            console.error('Error fetching attempts:', attemptsError);
          }
        } else {
          throw new Error('No results found');
        }
      } catch (apiError) {
        console.error('Error fetching results:', apiError);
        setError('Failed to fetch results: ' + (apiError.message || 'Unknown error'));
      }
    } catch (err) {
      console.error('Error fetching results:', err);
      if (err.response) {
        setError(err.response.data?.message || 'Failed to load exam results. Please try again later.');
      } else {
        setError('Failed to load exam results. Please try again later. ' + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    console.log('ExamResults component mounted with examId:', examId, isNewAttempt ? '(New Attempt)' : '');
    fetchResults();
  }, [examId, isNewAttempt]);

  useEffect(() => {
    // Check if document is in fullscreen mode
    if (document.fullscreenElement || 
        document.webkitFullscreenElement || 
        document.mozFullScreenElement || 
        document.msFullscreenElement) {
      
      console.log('Exiting fullscreen mode in results page');
      
      // Exit fullscreen
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(err => 
          console.warn('Error exiting fullscreen:', err)
        );
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      } else if (document.mozCancelFullScreen) {
        document.mozCancelFullScreen();
      } else if (document.msExitFullscreen) {
        document.msExitFullscreen();
      }
      
      // Dispatch exam submitted event to notify security components
      document.dispatchEvent(new CustomEvent('examSubmitted', { 
        detail: { submitted: true }
      }));
    }
  }, []);

  const formatDate = (dateString) => {
    const options = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    };
    return new Date(dateString).toLocaleString(undefined, options);
  };

  const handleChangeAttempt = (attemptIndex) => {
    setCurrentAttempt(attemptIndex);
  };

  const handleResultData = () => {
    if (!result) return null;

    if (!result.examTitle && !result.score && !result.result) {
      return (
        <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
          <Alert severity="info" sx={{ mb: 3 }}>
            Your exam results are still being processed. Please check back shortly.
          </Alert>
          <Button
            variant="outlined"
            startIcon={<ArrowBack />}
            onClick={() => navigate('/dashboard')}
          >
            Return to Dashboard
          </Button>
        </Container>
      );
    }

    try {
      // Improved logic to detect passed status from any format the API might return
      const isPassed = 
        result.result === 'pass' || 
        result.result === 'passed' || 
        result.passed === true || 
        (typeof result.percentage === 'string' && parseFloat(result.percentage) >= 60) ||
        (typeof result.percentage === 'number' && result.percentage >= 60);
        
      console.log("Pass status check:", {
        resultField: result.result, 
        passedField: result.passed, 
        percentage: result.percentage,
        isPassed: isPassed
      });
      
      const percentage = result.percentage || 
        ((result.score / result.totalQuestions) * 100).toFixed(2);

      const attemptNumber = result.attemptCount || 1;
      const remainingAttempts = (result.maxAttempts || 3) - attemptNumber;

      return (
        <Container maxWidth="md" sx={{ mt: 4, mb: 8 }}>
          <Paper elevation={3} sx={{ p: 4, borderRadius: 2 }}>
            {/* Result Header */}
            <Box sx={{ textAlign: 'center', mb: 4 }}>
              {isPassed ? (
                <CheckCircle color="success" sx={{ fontSize: 80, mb: 2 }} />
              ) : (
                <Cancel color="error" sx={{ fontSize: 80, mb: 2 }} />
              )}
              
              <Typography variant="h4" gutterBottom color={isPassed ? "success.main" : "error.main"}>
                {isPassed ? 'Exam Passed!' : 'Exam Not Passed'}
              </Typography>
              
              <Typography variant="h5" gutterBottom>
                {result.examTitle}
              </Typography>
            </Box>

            <Divider sx={{ mb: 4 }} />
            
            {/* Score Summary */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
              <Grid item xs={12} md={4}>
                <Card elevation={2}>
                  <CardContent sx={{ textAlign: 'center' }}>
                    <Typography variant="h6" color="primary" gutterBottom>
                      Score
                    </Typography>
                    <Typography variant="h4">
                      {result.score}/{result.totalQuestions}
                    </Typography>
                    <Typography variant="h5" color={isPassed ? "success.main" : "error.main"}>
                      {Math.round((result.score / result.totalQuestions) * 100)}%
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              
              <Grid item xs={12} md={4}>
                <Card elevation={2}>
                  <CardContent sx={{ textAlign: 'center' }}>
                    <Typography variant="h6" color="primary" gutterBottom>
                      Time Taken
                    </Typography>
                    <Typography variant="h4">
                      {Math.floor(result.timeTaken / 60)}:{String(result.timeTaken % 60).padStart(2, '0')}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      out of {result.duration} minutes
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              
              <Grid item xs={12} md={4}>
                <Card elevation={2}>
                  <CardContent sx={{ textAlign: 'center' }}>
                    <Typography variant="h6" color="primary" gutterBottom>
                      Attempt
                    </Typography>
                    <Typography variant="h4">
                      {attemptNumber}/{result.maxAttempts || 3}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {remainingAttempts > 0 ? 
                        `${remainingAttempts} attempts remaining` : 
                        'No attempts remaining'}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
            
            {/* Certification Section (if passed) */}
            {isPassed && result.certificateId && (
              <Box sx={{ 
                mb: 4, 
                p: 3, 
                bgcolor: 'success.light', 
                borderRadius: 2,
                textAlign: 'center'
              }}>
                <EmojiEvents color="success" sx={{ fontSize: 40, mb: 1 }} />
                <Typography variant="h5" gutterBottom color="success.dark">
                  Congratulations!
                </Typography>
                <Typography variant="body1" paragraph>
                  You have successfully passed this exam and earned a certificate.
                </Typography>
                <Button
                  variant="contained"
                  color="success"
                  onClick={() => window.open(`/api/certificates/${result.certificateId}`, '_blank')}
                >
                  View Certificate
                </Button>
              </Box>
            )}
            
            {/* Retry Section (if failed and attempts remaining) */}
            {!isPassed && remainingAttempts > 0 && (
              <Box sx={{ 
                mb: 4, 
                p: 3, 
                bgcolor: 'info.light', 
                borderRadius: 2,
                textAlign: 'center'
              }}>
                <Typography variant="h6" gutterBottom color="info.dark">
                  Don't give up!
                </Typography>
                <Typography variant="body1" paragraph>
                  You can try again. You have {remainingAttempts} attempts remaining.
                </Typography>
                <Button
                  variant="contained"
                  color="info"
                  onClick={() => navigate(`/exams/attend/${examId}?newAttempt=true`, {
                    state: { fromExamCompletion: true, completedExamId: examId }
                  })}
                >
                  Try Again
                </Button>
              </Box>
            )}
            
            {/* No attempts remaining warning */}
            {!isPassed && remainingAttempts <= 0 && (
              <Box sx={{ 
                mb: 4, 
                p: 3, 
                bgcolor: 'error.light', 
                borderRadius: 2,
                textAlign: 'center'
              }}>
                <Typography variant="h6" gutterBottom color="error.dark">
                  Maximum Attempts Reached
                </Typography>
                <Typography variant="body1">
                  You have no remaining attempts for this exam.
                </Typography>
              </Box>
            )}
            
            {/* Actions */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
              <Button
                variant="outlined"
                startIcon={<ArrowBack />}
                onClick={() => navigate('/available-exams', { 
                  state: { fromExamCompletion: true, completedExamId: examId }
                })}
              >
                Back to Exams
              </Button>
              
              <Button
                variant="contained"
                onClick={() => navigate(`/exam-details/${examId}`)}
              >
                Exam Details
              </Button>
            </Box>
          </Paper>
        </Container>
      );
    } catch (renderError) {
      console.error('Error rendering result:', renderError);

      return (
        <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
          <Button
            variant="outlined"
            startIcon={<ArrowBack />}
            onClick={() => navigate('/dashboard')}
            sx={{ mb: 3 }}
          >
            Back to Dashboard
          </Button>

          <Paper elevation={3} sx={{ p: 3 }}>
            <Typography variant="h4" gutterBottom>
              Exam Results
            </Typography>

            <Typography variant="body1" paragraph>
              Your exam has been completed. Here is the raw result data:
            </Typography>

            <Box sx={{ p: 2, bgcolor: 'background.paper', borderRadius: 1, mb: 3 }}>
              <pre style={{ whiteSpace: 'pre-wrap', overflow: 'auto' }}>{JSON.stringify(result, null, 2)}</pre>
            </Box>

            <Button variant="contained" color="primary" onClick={() => window.location.reload()}>
              Refresh Results
            </Button>
          </Paper>
        </Container>
      );
    }
  };

  console.log(result);

  console.log('Has answers array:', result && result.answers ? 'Yes' : 'No');
  if (result && result.answers) {
    console.log('Answers array length:', result.answers.length);
  }

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ mt: 4, mb: 4, textAlign: 'center' }}>
        <CircularProgress />
        <Typography variant="body1" sx={{ mt: 2 }}>
          Loading exam results...
        </Typography>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            startIcon={<ArrowBack />}
            onClick={() => navigate('/dashboard')}
          >
            Return to Dashboard
          </Button>
          <Button variant="contained" color="primary" onClick={fetchResults}>
            Refresh Results
          </Button>
        </Box>
      </Container>
    );
  }

  if (!result) {
    return (
      <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
        <Alert severity="info">No results found for this exam.</Alert>
        <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
          <Button
            variant="outlined"
            startIcon={<ArrowBack />}
            onClick={() => navigate('/dashboard')}
          >
            Return to Dashboard
          </Button>
          <Button variant="contained" color="primary" onClick={fetchResults}>
            Refresh Results
          </Button>
        </Box>
      </Container>
    );
  }

  return handleResultData();
};

export default ExamResults;

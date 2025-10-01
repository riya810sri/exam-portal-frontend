import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiRequest } from '../../config/api';
import { EndPOINTS } from '../../config/endpoints';

import {
  Box,
  Container,
  Typography,
  Paper,
  Button,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Alert,
  CircularProgress,
  Chip,
  Stack
} from '@mui/material';

import {
  AccessTime,
  CheckCircle,
  HelpOutline,
  Info,
  NotInterested,
  PlayArrow,
  Refresh
} from '@mui/icons-material';

const ExamStartPage = () => {
  const { examId } = useParams();
  const navigate = useNavigate();
  
  const [exam, setExam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [examStatus, setExamStatus] = useState({
    canTake: true,
    isPassed: false,
    isMaxAttemptsReached: false,
    currentAttempt: 0,
    maxAttempts: 3, // Default max attempts
    lastScore: null,
    bestScore: null,
  });

  // Fetch exam details and check eligibility
  useEffect(() => {
    const fetchExamDetails = async () => {
      try {
        setLoading(true);
        const sessionId = localStorage.getItem('sessionId');
        
        if (!sessionId) {
          setError('You must be logged in to view exam details');
          setLoading(false);
          return;
        }
        
        // First fetch the exam details
        const examResponse = await apiRequest(EndPOINTS.examDetails(examId), null, {
          headers: {
            Authorization: sessionId
          }
        });
        
        console.log('Exam details:', examResponse);
        setExam(examResponse);
        
        // Then check eligibility to take this exam
        try {
          const eligibilityResponse = await apiRequest(
            EndPOINTS.checkExamEligibility(examId), 
            null,
            {
              headers: {
                Authorization: sessionId
              }
            }
          );
          
          console.log('Eligibility check:', eligibilityResponse);
          
          setExamStatus({
            canTake: eligibilityResponse.canTake !== false,
            isPassed: eligibilityResponse.isPassed || false,
            isMaxAttemptsReached: eligibilityResponse.isMaxAttemptsReached || false,
            currentAttempt: eligibilityResponse.attemptCount || 0,
            maxAttempts: eligibilityResponse.maxAttempts || 3,
            lastScore: eligibilityResponse.lastScore,
            bestScore: eligibilityResponse.bestScore,
          });
        } catch (eligibilityError) {
          console.error('Eligibility check error:', eligibilityError);
          // If there's an error, assume user can take the exam but show a warning
          setError('Could not verify exam eligibility. Some restrictions might apply.');
        }
      } catch (error) {
        console.error('Error fetching exam details:', error);
        setError('Failed to load exam details. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchExamDetails();
  }, [examId]);

  const startExam = (isNewAttempt = false) => {
    // If this is a new attempt after passing, we add a query parameter
    const queryParam = isNewAttempt ? '?newAttempt=true' : '';
    navigate(`/attend-exam/${examId}${queryParam}`);
  };

  const handleStartExam = () => {
    if (examStatus.isPassed) {
      // If exam is already passed, this must be a new attempt
      startExam(true);
    } else {
      // Normal start for first attempt or retry after failing
      startExam(false);
    }
  };

  const getStatusMessage = () => {
    if (examStatus.isPassed) {
      return {
        severity: 'success',
        message: 'You have already passed this exam.',
        icon: <CheckCircle />,
      };
    }
    
    if (examStatus.isMaxAttemptsReached) {
      return {
        severity: 'error',
        message: 'You have reached the maximum number of attempts for this exam.',
        icon: <NotInterested />,
      };
    }
    
    if (examStatus.currentAttempt > 0) {
      return {
        severity: 'warning',
        message: `You have attempted this exam ${examStatus.currentAttempt} time(s) already. You have ${examStatus.maxAttempts - examStatus.currentAttempt} attempts remaining.`,
        icon: <Refresh />,
      };
    }
    
    return {
      severity: 'info',
      message: 'Good luck with your exam!',
      icon: <Info />,
    };
  };

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ mt: 5, textAlign: 'center' }}>
        <CircularProgress />
        <Typography variant="body1" sx={{ mt: 2 }}>
          Loading exam information...
        </Typography>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="md" sx={{ mt: 5 }}>
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
        <Button variant="contained" color="primary" onClick={() => navigate('/dashboard')}>
          Return to Dashboard
        </Button>
      </Container>
    );
  }

  if (!exam) {
    return (
      <Container maxWidth="md" sx={{ mt: 5 }}>
        <Alert severity="warning">
          Exam not found. The exam may have been removed or you don't have access to it.
        </Alert>
        <Button 
          variant="contained" 
          color="primary" 
          onClick={() => navigate('/dashboard')}
          sx={{ mt: 2 }}
        >
          Return to Dashboard
        </Button>
      </Container>
    );
  }

  const statusInfo = getStatusMessage();

  return (
    <Container maxWidth="md" sx={{ mt: 5, mb: 5 }}>
      <Paper elevation={3} sx={{ p: 4, borderRadius: 2 }}>
        <Typography variant="h4" color="primary" gutterBottom>
          {exam.title}
        </Typography>
        
        {exam.description && (
          <Typography variant="body1" paragraph>
            {exam.description}
          </Typography>
        )}
        
        <Divider sx={{ my: 2 }} />
        
        <Box sx={{ mb: 3 }}>
          <Typography variant="h5" gutterBottom>
            Exam Information
          </Typography>
          
          <List disablePadding>
            <ListItem sx={{ py: 1 }}>
              <ListItemIcon>
                <AccessTime color="primary" />
              </ListItemIcon>
              <ListItemText 
                primary="Duration" 
                secondary={`${exam.duration || 30} minutes`} 
              />
            </ListItem>
            
            <ListItem sx={{ py: 1 }}>
              <ListItemIcon>
                <HelpOutline color="primary" />
              </ListItemIcon>
              <ListItemText 
                primary="Total Questions" 
                secondary={exam.totalQuestions || 'Not specified'} 
              />
            </ListItem>
          </List>
        </Box>
        
        {examStatus.currentAttempt > 0 && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="h5" gutterBottom>
              Your Attempt History
            </Typography>
            
            <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
              <Chip 
                icon={<Info />} 
                label={`Attempt: ${examStatus.currentAttempt} of ${examStatus.maxAttempts}`} 
                color="primary" 
                variant="outlined"
              />
              
              {examStatus.lastScore !== null && (
                <Chip 
                  icon={<Info />} 
                  label={`Last Score: ${examStatus.lastScore}%`} 
                  color={examStatus.isPassed ? "success" : "error"} 
                  variant="outlined"
                />
              )}
              
              {examStatus.bestScore !== null && (
                <Chip 
                  icon={<CheckCircle />} 
                  label={`Best Score: ${examStatus.bestScore}%`} 
                  color="success" 
                  variant="outlined"
                />
              )}
            </Stack>
          </Box>
        )}
        
        <Alert 
          severity={statusInfo.severity}
          icon={statusInfo.icon}
          sx={{ mb: 3 }}
        >
          {statusInfo.message}
        </Alert>
        
        <Divider sx={{ my: 2 }} />
        
        <Box sx={{ mb: 2 }}>
          <Typography variant="h5" gutterBottom>
            Exam Rules
          </Typography>
          
          <List>
            <ListItem>
              <ListItemIcon>
                <Info fontSize="small" color="primary" />
              </ListItemIcon>
              <ListItemText primary="Do not refresh the page during the exam." />
            </ListItem>
            
            <ListItem>
              <ListItemIcon>
                <Info fontSize="small" color="primary" />
              </ListItemIcon>
              <ListItemText primary="Once the time is up, your answers will be automatically submitted." />
            </ListItem>
            
            <ListItem>
              <ListItemIcon>
                <Info fontSize="small" color="primary" />
              </ListItemIcon>
              <ListItemText primary="You must answer all questions to complete the exam." />
            </ListItem>
            
            <ListItem>
              <ListItemIcon>
                <Info fontSize="small" color="primary" />
              </ListItemIcon>
              <ListItemText primary={`Maximum attempts allowed: ${examStatus.maxAttempts}`} />
            </ListItem>
          </List>
        </Box>
        
        <Box sx={{ display: 'flex', gap: 2, mt: 4 }}>
          <Button
            variant="outlined"
            color="primary"
            onClick={() => navigate('/dashboard')}
            fullWidth
          >
            Back to Dashboard
          </Button>
          
          <Button
            variant="contained"
            color="primary"
            startIcon={<PlayArrow />}
            onClick={handleStartExam}
            disabled={!examStatus.canTake || examStatus.isMaxAttemptsReached}
            fullWidth
          >
            {examStatus.isPassed ? "Retake Exam" : "Start Exam"}
          </Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default ExamStartPage;

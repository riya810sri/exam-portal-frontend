import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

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
  Alert
} from '@mui/material';
import {
  CheckCircle,
  Cancel,
  ArrowBack,
  CalendarToday,
  AccessTime,
  Score
} from '@mui/icons-material';
import { apiRequest } from '../config/api';
import { EndPOINTS } from '../config/endpoints';



const ExamResults = () => {
  const { examId } = useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchResults = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');

        if (!token) {
          setError('You must be logged in to view results');
          setLoading(false);
          return;
        }

        if (!examId) {
          setError('Invalid exam ID.');
          setLoading(false);
          return;
        }
        
        console.log('Fetching results from:', EndPOINTS.examResult(examId).url);
        
        try {
          // First try with apiRequest
          const response = await apiRequest(EndPOINTS.examResult(examId), {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          console.log("Response from backend:", response);
            
          if (response) {
            setResult(response);
          } else {
            throw new Error('No results found');
          }
        } catch (apiError) {
          console.error('API request failed, trying direct fetch:', apiError);
          
          // If apiRequest fails, try direct fetch as fallback
          const directResponse = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/exam-attendance/${examId}/result`, {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            }
          });
          
          console.log('Direct fetch status:', directResponse.status);
          
          if (directResponse.ok) {
            const resultData = await directResponse.json();
            console.log('Direct fetch result:', resultData);
            setResult(resultData);
          } else {
            throw new Error(`Direct fetch failed with status ${directResponse.status}`);
          }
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

    console.log('ExamResults component mounted with examId:', examId);
    fetchResults();
  }, [examId]);

  const formatDate = (dateString) => {
    const options = {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    };
    return new Date(dateString).toLocaleString(undefined, options);
  };

  // Check if result has the expected structure before rendering
  const handleResultData = () => {
    if (!result) return null;
    
    // Check if we have a meaningful result object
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
      // Try to render with the expected structure
      const isPassed = result.result === "pass";
      const percentage = ((result.score / result.totalQuestions) * 100).toFixed(2);
      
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
              {result.examTitle || 'Exam Results'}
            </Typography>
    
            <Box display="flex" flexWrap="wrap" gap={2} sx={{ mb: 3 }}>
              <Chip
                icon={<Score />}
                label={`Score: ${result.score || 0}/${result.totalQuestions || 1}`}
                color={isPassed ? "success" : "error"}
                variant="outlined"
              />
    
              <Chip
                icon={<Score />}
                label={`${percentage}%`}
                color={isPassed ? "success" : "error"}
                variant="outlined"
              />
    
              <Chip
                label={isPassed ? "PASSED" : "FAILED"}
                color={isPassed ? "success" : "error"}
              />
            </Box>
    
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle1" gutterBottom>
                <CalendarToday fontSize="small" sx={{ mr: 1, verticalAlign: 'middle' }} />
                Completed on: {formatDate(result.endTime || new Date())}
              </Typography>
    
              <Typography variant="subtitle1" gutterBottom>
                <AccessTime fontSize="small" sx={{ mr: 1, verticalAlign: 'middle' }} />
                Time taken: {Math.ceil((new Date(result.endTime || Date.now()) - new Date(result.startTime || Date.now())) / 60000)} minutes
              </Typography>
            </Box>
    
            <Divider sx={{ mb: 3 }} />
    
            <Typography variant="h5" gutterBottom>
              Question Breakdown
            </Typography>
    
            {(() => {
              // First check for answers array
              if (result.answers && result.answers.length > 0) {
                return (
                  <List>
                    {result.answers.map((question, index) => (
                      <Paper
                        key={index}
                        variant="outlined"
                        sx={{
                          mb: 2,
                          p: 2,
                          bgcolor: question.isCorrect ? 'rgba(76, 175, 80, 0.1)' : 'rgba(244, 67, 54, 0.1)'
                        }}
                      >
                        <Typography variant="h6" gutterBottom>
                          Question {index + 1}: {question.question}
                        </Typography>
                        
                        {question.userAnswer && (
                          <Typography variant="body1" sx={{ mt: 1 }}>
                            Your answer: <strong>{question.userAnswer}</strong>
                          </Typography>
                        )}
                        
                        {!question.isCorrect && question.correctAnswer && (
                          <Typography variant="body1" color="success.main" sx={{ mt: 1 }}>
                            Correct answer: <strong>{question.correctAnswer}</strong>
                          </Typography>
                        )}
    
                        <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                          {question.isCorrect ? (
                            <CheckCircle color="success" fontSize="small" sx={{ mr: 1 }} />
                          ) : (
                            <Cancel color="error" fontSize="small" sx={{ mr: 1 }} />
                          )}
                          <Typography
                            variant="body2"
                            color={question.isCorrect ? "success.main" : "error"}
                          >
                            {question.isCorrect ? "Correct" : "Incorrect"}
                          </Typography>
                        </Box>
                      </Paper>
                    ))}
                  </List>
                );
              }
              // Then check for questions array (alternative field name in API)
              else if (result.questions && result.questions.length > 0) {
                return (
                  <List>
                    {result.questions.map((question, index) => (
                      <Paper
                        key={index}
                        variant="outlined"
                        sx={{
                          mb: 2,
                          p: 2,
                          bgcolor: question.isCorrect ? 'rgba(76, 175, 80, 0.1)' : 'rgba(244, 67, 54, 0.1)'
                        }}
                      >
                        <Typography variant="h6" gutterBottom>
                          Question {index + 1}: {question.question || question.questionText}
                        </Typography>
                        
                        {question.userAnswer && (
                          <Typography variant="body1" sx={{ mt: 1 }}>
                            Your answer: <strong>{question.userAnswer}</strong>
                          </Typography>
                        )}
                        
                        {!question.isCorrect && question.correctAnswer && (
                          <Typography variant="body1" color="success.main" sx={{ mt: 1 }}>
                            Correct answer: <strong>{question.correctAnswer}</strong>
                          </Typography>
                        )}
    
                        <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                          {question.isCorrect ? (
                            <CheckCircle color="success" fontSize="small" sx={{ mr: 1 }} />
                          ) : (
                            <Cancel color="error" fontSize="small" sx={{ mr: 1 }} />
                          )}
                          <Typography
                            variant="body2"
                            color={question.isCorrect ? "success.main" : "error"}
                          >
                            {question.isCorrect ? "Correct" : "Incorrect"}
                          </Typography>
                        </Box>
                      </Paper>
                    ))}
                  </List>
                );
              }
              // No question data available
              else {
                return (
                  <Typography variant="body1">
                    No question details available.
                  </Typography>
                );
              }
            })()}
          </Paper>
        </Container>
      );
    } catch (renderError) {
      console.error('Error rendering result:', renderError);
      
      // Return a simplified fallback view if the structure is unexpected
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
              <pre style={{ whiteSpace: 'pre-wrap', overflow: 'auto' }}>
                {JSON.stringify(result, null, 2)}
              </pre>
            </Box>
            
            <Button
              variant="contained"
              color="primary"
              onClick={() => window.location.reload()}
            >
              Refresh Results
            </Button>
          </Paper>
        </Container>
      );
    }
  };

  console.log(result);
  
  console.log("Has answers array:", result && result.answers ? "Yes" : "No");
  if (result && result.answers) {
    console.log("Answers array length:", result.answers.length);
  }
  
  // Return the appropriate UI based on loading/error/result state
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
          <Button 
            variant="contained"
            color="primary"
            onClick={() => {
              setError('');
              setLoading(true);
              fetchResults();
            }}
          >
            Refresh Results
          </Button>
        </Box>
      </Container>
    );
  }

  if (!result) {
    return (
      <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
        <Alert severity="info">
          No results found for this exam.
        </Alert>
        <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
          <Button
            variant="outlined"
            startIcon={<ArrowBack />}
            onClick={() => navigate('/dashboard')}
          >
            Return to Dashboard
          </Button>
          <Button 
            variant="contained"
            color="primary"
            onClick={() => {
              setLoading(true);
              fetchResults();
            }}
          >
            Refresh Results
          </Button>
        </Box>
      </Container>
    );
  }

  return handleResultData();
};

export default ExamResults;


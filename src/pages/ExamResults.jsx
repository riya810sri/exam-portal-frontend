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
        const response = await apiRequest(EndPOINTS.examResult(examId), {
          headers: { 'Authorization': `Bearer ${token}` }
        });
          console.log("REsponse =.>" ,response);
          // console.log('Exam ID:', examId);
// console.log('API Request URL:', EndPOINTS.examResult(examId));

          
        if (response) {
          setResult(response);
        } else {
          setError('No results found for this exam');
        }
      } catch (err) {
        console.error('Error fetching results:', err);
        if (err.response) {
          setError(err.response.data.message || 'Failed to load exam results. Please try again later.');
        } else {
          setError('Failed to load exam results. Please try again later.');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [examId]);

  const formatDate = (dateString) => {
    const options = {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    };
    return new Date(dateString).toLocaleString(undefined, options);
  };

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

  if (!result) {
    return (
      <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
        <Alert severity="info">
          No results found for this exam.
        </Alert>
        <Button
          variant="outlined"
          startIcon={<ArrowBack />}
          onClick={() => navigate('/dashboard')}
          sx={{ mt: 2 }}
        >
          Return to Dashboard
        </Button>
      </Container>
    );
  }
console.log(result);

  const isPassed = result.result === "pass";
  console.log("REsult",result);
  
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
          {result.examTitle}
        </Typography>

        <Box display="flex" flexWrap="wrap" gap={2} sx={{ mb: 3 }}>
          <Chip
            icon={<Score />}
            label={`Score: ${result.score}/${result.totalQuestions}`}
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
            Completed on: {formatDate(result.endTime)}
          </Typography>

          <Typography variant="subtitle1" gutterBottom>
            <AccessTime fontSize="small" sx={{ mr: 1, verticalAlign: 'middle' }} />
            Time taken: {Math.ceil((new Date(result.endTime) - new Date(result.startTime)) / 60000)} minutes
          </Typography>
        </Box>

        <Divider sx={{ mb: 3 }} />

        <Typography variant="h5" gutterBottom>
          Question Breakdown
        </Typography>

        {result.answers && result.answers.length > 0 ? (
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

                {/* <Typography variant="body1" gutterBottom>
                  Your answer: {question.userAnswer}
                </Typography>

                {!question.isCorrect && (
                  <Typography variant="body1" color="success.main" gutterBottom>
                    Correct answer: {question.correctAnswer}
                  </Typography>
                )} */}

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
        ) : (
          <Typography variant="body1">
            No question details available.
          </Typography>
        )}
      </Paper>
    </Container>
  );
};

export default ExamResults;


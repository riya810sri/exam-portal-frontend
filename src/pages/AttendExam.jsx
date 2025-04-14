import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || '';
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
  Chip
} from '@mui/material';
import { 
  AccessTime, 
  ArrowBack, 
  ArrowForward,
  Done
} from '@mui/icons-material';

const AttendExam = () => {
  const { examId } = useParams();
  const navigate = useNavigate();
  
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
  
  // Fetch exam status on component mount
  useEffect(() => {
    fetchExamStatus();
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
  
  // Fetch exam status
  const fetchExamStatus = async () => {
    try {
      setLoading(true);
      
      // Get auth token from localStorage
      const token = localStorage.getItem('token');
      
      if (!token) {
        setError('You must be logged in to access the exam');
        setLoading(false);
        return;
      }
      
      const response = await axios.get(`${API_BASE_URL}/api/exam-attendance/${examId}/status`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.data) {
        setExamStatus(response.data);
        setTimeRemaining(response.data.timeRemaining || 0);
        fetchQuestion(1);
      } else {
        // If no existing attendance, start a new exam session
        fetchQuestion(1);
      }
    } catch (err) {
      console.error('Error fetching exam status:', err);
      if (err.response && err.response.status === 401) {
        setError('Session expired. Please login again.');
      } else {
        setError('Failed to load exam. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };
  
  // Fetch question by page number
  const fetchQuestion = async (page) => {
    try {
      setLoading(true);
      
      // Get auth token from localStorage
      const token = localStorage.getItem('token');
      
      if (!token) {
        setError('You must be logged in to access the exam');
        setLoading(false);
        return;
      }
      
      const response = await axios.get(`${API_BASE_URL}/api/exam-attendance/${examId}/attend`, {
        params: { page },
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.data) {
        setCurrentQuestion(response.data.question);
        setSelectedAnswer(response.data.userAnswer || '');
        setCurrentPage(response.data.currentPage || page);
        
        // Update exam status if provided
        if (response.data.totalQuestions) {
          setExamStatus(prev => ({
            ...prev,
            totalPages: response.data.totalPages,
            totalQuestions: response.data.totalQuestions,
            timeRemaining: response.data.timeRemaining
          }));
          
          if (response.data.timeRemaining) {
            setTimeRemaining(response.data.timeRemaining);
          }
        }
      }
    } catch (err) {
      console.error('Error fetching question:', err);
      if (err.response && err.response.status === 401) {
        setError('Session expired. Please login again.');
      } else {
        setError('Failed to load question. Please try again later.');
      }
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
      
      // Get auth token from localStorage
      const token = localStorage.getItem('token');
      
      if (!token) {
        setError('You must be logged in to submit answers');
        setSubmitting(false);
        return;
      }
      
      const response = await axios.post(`${API_BASE_URL}/api/exam-attendance/${examId}/submit-answer`, {
        questionId: currentQuestion._id,
        selectedAnswer
      }, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      // Clear any error
      setError('');
      
      // Navigate to next question
      if (currentPage < examStatus.totalPages) {
        fetchQuestion(currentPage + 1);
      }
    } catch (err) {
      console.error('Error submitting answer:', err);
      if (err.response && err.response.status === 401) {
        setError('Session expired. Please login again.');
      } else {
        setError('Failed to submit answer. Please try again.');
      }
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
      
      // Get auth token from localStorage
      const token = localStorage.getItem('token');
      
      if (!token) {
        setError('You must be logged in to complete the exam');
        setSubmitting(false);
        return;
      }
      
      const response = await axios.post(`${API_BASE_URL}/api/exam-attendance/${examId}/complete`, {}, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.data) {
        // Navigate to results page immediately after completion
        navigate(`/exam-results/${examId}`);
      }
    } catch (err) {
      console.error('Error completing exam:', err);
      if (err.response && err.response.status === 401) {
        setError('Session expired. Please login again.');
      } else {
        setError('Failed to complete exam. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };
  
  // Fetch exam result
  const fetchExamResult = async () => {
    try {
      setLoading(true);
      
      // Get auth token from localStorage
      const token = localStorage.getItem('token');
      
      if (!token) {
        setError('You must be logged in to view results');
        setLoading(false);
        return;
      }
      
      const response = await axios.get(`${API_BASE_URL}/api/exam-attendance/${examId}/result`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.data) {
        setExamResult(response.data);
        setExamStatus(prev => ({ ...prev, completed: true }));
      }
    } catch (err) {
      console.error('Error fetching exam result:', err);
      if (err.response && err.response.status === 401) {
        setError('Session expired. Please login again.');
      } else {
        setError('Failed to load exam results. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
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
  // const renderExamInterface = () => {
  //   if (!currentQuestion) return null;
    
  //   return (
  //     <Container maxWidth="md" sx={{ mt: 2, mb: 4 }}>
  //       <Paper elevation={3} sx={{ p: { xs: 2, md: 4 } }}>
  //         {/* Exam header */}
  //         <Box sx={{ mb: 3 }}>
  //           <Typography variant="h5" gutterBottom>
  //             {examStatus.title}
  //           </Typography>
            
  //           <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', mb: 2 }}>
  //             <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center' }}>
  //               <AccessTime fontSize="small" sx={{ mr: 0.5 }} />
  //               Time Remaining: {formatTime(timeRemaining)}
  //             </Typography>
              
  //             <Chip 
  //               label={`Question ${currentPage} of ${examStatus.totalPages}`} 
  //               variant="outlined" 
  //               size="small"
  //             />
  //           </Box>
            
  //           <LinearProgress 
  //             variant="determinate" 
  //             value={calculateProgress()} 
  //             sx={{ height: 10, borderRadius: 5 }}
  //           />
  //         </Box>
          
  //         {/* Question */}
  //         <Box sx={{ mb: 4 }}>
  //           <Card variant="outlined" sx={{ mb: 3 }}>
  //             <CardContent>
  //               <Typography variant="h6" gutterBottom>
  //                 {currentQuestion.text}
  //               </Typography>
  //             </CardContent>
  //           </Card>
            
  //           <FormControl component="fieldset" sx={{ width: '100%' }}>
  //             <FormLabel component="legend">Select your answer:</FormLabel>
  //             <RadioGroup 
  //               name="answer-options" 
  //               value={selectedAnswer} 
  //               onChange={handleAnswerChange}
  //               sx={{ mt: 2 }}
  //             >
  //               {currentQuestion.options && currentQuestion.options.map((option, index) => (
  //                 <FormControlLabel 
  //                   key={index} 
  //                   value={option} 
  //                   control={<Radio />} 
  //                   label={option}
  //                   sx={{ 
  //                     mb: 1, 
  //                     p: 1, 
  //                     border: '1px solid #eee', 
  //                     borderRadius: 1,
  //                     '&:hover': {
  //                       backgroundColor: 'rgba(0, 0, 0, 0.04)'
  //                     }
  //                   }}
  //                 />
  //               ))}
  //             </RadioGroup>
  //           </FormControl>
  //         </Box>
          
  //         {/* Navigation buttons */}
  //         <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
  //           <Button
  //             variant="outlined"
  //             onClick={handlePrevQuestion}
  //             startIcon={<ArrowBack />}
  //             disabled={currentPage === 1 || submitting}
  //           >
  //             Previous
  //           </Button>
            
  //           {currentPage < examStatus.totalPages ? (
  //             <Button
  //               variant="contained"
  //               color="primary"
  //               onClick={handleAnswerSubmit}
  //               endIcon={<ArrowForward />}
  //               disabled={!selectedAnswer || submitting}
  //             >
  //               {submitting ? 'Saving...' : 'Next'}
  //             </Button>
  //           ) : (
  //             <Button
  //               variant="contained"
  //               color="success"
  //               onClick={handleCompleteExam}
  //               endIcon={<Done />}
  //               disabled={!selectedAnswer || submitting}
  //             >
  //               {submitting ? 'Submitting...' : 'Complete Exam'}
  //             </Button>
  //           )}
  //         </Box>
  //       </Paper>
  //     </Container>
  //   );
  // };
  

  // Render exam interface
const renderExamInterface = () => {
  if (!currentQuestion) return null;

  return (
    <Container maxWidth="md" sx={{ mt: 2, mb: 4 }}>
      <Paper elevation={3} sx={{ p: { xs: 2, md: 4 } }}>
        {/* Exam header */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="h5" gutterBottom>
            {examStatus.title}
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
              label={`Question ${currentPage} of ${examStatus.totalPages}`}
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

          {currentPage < examStatus.totalPages ? (
            <Button
              variant="contained"
              color="primary"
              onClick={handleAnswerSubmit}
              endIcon={<ArrowForward />}
              disabled={!selectedAnswer || submitting}
            >
              {submitting ? 'Saving...' : 'Next...'}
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

  if (loading && !currentQuestion && !examResult) {
    return (
      <Container sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress size={60} />
      </Container>
    );
  }
  
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f5f5f5', py: 4 }}>
      {error && (
        <Container maxWidth="md">
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        </Container>
      )}
      
      {examStatus?.completed ? renderResultView() : renderExamInterface()}
    </Box>
  );
};

export default AttendExam; 
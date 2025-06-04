import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../config/api';
import { EndPOINTS } from '../config/endpoints';
import {
  Container,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  CircularProgress,
  Alert,
  Chip,
  Divider
} from '@mui/material';
import { School, Timer, CheckCircle, ArrowForward } from '@mui/icons-material';

const MyExams = () => {
  const navigate = useNavigate();
  const [myExams, setMyExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    console.log('MyExam - Component loaded, fetching data...');
    const fetchMyExams = async () => {
      try {
        setLoading(true);
        const sessionId = localStorage.getItem('sessionId');
        
        if (!sessionId) {
          setError('You need to be logged in to view your exams');
          setLoading(false);
          return;
        }
        
        console.log('MyExam - Making API request for user exams');
        
        // Using the main exam fetch endpoint since we're showing all exams to the user
        const response = await apiRequest(
          EndPOINTS.examFetch,
          null,
          {
            headers: {
              Authorization: sessionId
            }
          }
        );
        
        console.log('MyExam - API response received:', response);
        
        if (Array.isArray(response)) {
          // Filter published exams only for student view
          const publishedExams = response.filter(exam => exam.status === 'PUBLISHED');
          setMyExams(publishedExams);
          console.log('MyExam - Filtered published exams:', publishedExams.length);
        } else if (response && Array.isArray(response.exams)) {
          const publishedExams = response.exams.filter(exam => exam.status === 'PUBLISHED');
          setMyExams(publishedExams);
          console.log('MyExam - Filtered published exams:', publishedExams.length);
        } else {
          setMyExams([]);
          console.log('MyExam - No exams found in response');
        }
      } catch (err) {
        console.error('MyExam - Error fetching exams:', err);
        setError('Failed to load your exams. Please try again later.');
      } finally {
        setLoading(false);
        console.log('MyExam - Data loading completed');
      }
    };
    
    fetchMyExams();
  }, []);

  const handleGoToPurchase = () => {
    navigate('/all-exam');
  };
  
  const handleStartExam = (examId) => {
    navigate(`/attend-exam/${examId}`);
  };
  
  const getQuestionCount = (exam) => {
    console.log('MyExam - getQuestionCount input exam:', exam.title || 'Unknown');
    
    // Check for the new API structure first
    if (exam.totalQuestions !== undefined) {
      console.log('MyExam - Found totalQuestions:', exam.totalQuestions);
      return exam.totalQuestions;
    }
    
    if (exam.questionCount !== undefined) {
      console.log('MyExam - Found questionCount:', exam.questionCount);
      return exam.questionCount;
    }
    
    // Fallback to old structure for backward compatibility
    if (exam.sections && exam.sections.mcqs) {
      console.log('MyExam - Found mcqs section with length:', exam.sections.mcqs.length);
      return exam.sections.mcqs.length;
    }
    
    console.log('MyExam - No question count found, returning default');
    return '?';
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress size={60} />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        My Exams
      </Typography>
      
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}
      
      {myExams.length > 0 ? (
        <Grid container spacing={3}>
          {myExams.map((exam) => (
            <Grid item key={exam._id} xs={12} sm={6} md={4}>
              <Card 
                sx={{ 
                  height: '100%', 
                  display: 'flex', 
                  flexDirection: 'column',
                  transition: 'transform 0.2s ease-in-out',
                  '&:hover': {
                    transform: 'translateY(-5px)',
                    boxShadow: '0 10px 20px rgba(0,0,0,0.1)'
                  }
                }}
              >
                <CardContent sx={{ flexGrow: 1 }}>
                  <Typography variant="h5" component="h2" gutterBottom>
                    {exam.title}
                  </Typography>
                  
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    {exam.description || 'No description available'}
                  </Typography>
                  
                  <Divider sx={{ my: 1.5 }} />
                  
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <Timer fontSize="small" color="action" sx={{ mr: 1 }} />
                    <Typography variant="body2">
                      Duration: {exam.duration} minutes
                    </Typography>
                  </Box>
                  
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <School fontSize="small" color="action" sx={{ mr: 1 }} />
                    <Typography variant="body2">
                      Total Questions: {getQuestionCount(exam)}
                    </Typography>
                  </Box>
                  
                  {exam.status && (
                    <Chip 
                      icon={<CheckCircle />}
                      label={exam.status}
                      color={exam.status === 'PUBLISHED' ? 'success' : 'primary'}
                      size="small"
                      sx={{ mt: 1 }}
                    />
                  )}
                </CardContent>
                
                <CardActions>
                  <Button 
                    size="small" 
                    color="primary"
                    onClick={() => handleStartExam(exam._id)}
                    endIcon={<ArrowForward />}
                    fullWidth
                    variant="contained"
                  >
                    Start Exam
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 6 }}>
          <Box sx={{ width: '100px', height: '100px', mb: 3, color: 'primary.main' }}>
            <svg viewBox="0 0 100 100" width="100%" height="100%">
              <circle cx="50" cy="50" r="45" fill="currentColor" opacity="0.2" />
              <path 
                d="M50 15 
                   A 35 35 0 1 1 15 50 
                   A 35 35 0 1 1 50 15" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="4"
              />
              <path 
                d="M35 50 L45 60 L65 40" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="6" 
                strokeLinecap="round" 
                strokeLinejoin="round"
              />
            </svg>
          </Box>
          
          <Typography variant="h4" color="primary.main" fontWeight="bold" gutterBottom>
            No Exams Found
          </Typography>
          
          <Typography variant="body1" color="text.secondary" align="center" sx={{ mb: 3 }}>
            You haven't enrolled in any exams yet. Explore our available exams to get started.
          </Typography>
          
          <Button 
            onClick={handleGoToPurchase}
            variant="contained"
            size="large"
            endIcon={<ArrowForward />}
          >
            Explore Exams
          </Button>
        </Box>
      )}
    </Container>
  );
};

export default MyExams;
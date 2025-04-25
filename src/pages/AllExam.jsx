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
  TextField,
  InputAdornment,
  Divider
} from '@mui/material';
import { School, Timer, Search, ArrowForward, EventNote } from '@mui/icons-material';

const AllExam = () => {
  const navigate = useNavigate();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchAllExams = async () => {
      try {
        setLoading(true);
        const sessionId = localStorage.getItem('sessionId');
        
        if (!sessionId) {
          setError('You need to be logged in to view available exams');
          setLoading(false);
          return;
        }
        
        // Using the main exam endpoint to fetch all exams
        const response = await apiRequest(
          EndPOINTS.examFetch,
          null,
          {
            headers: {
              Authorization: sessionId
            }
          }
        );
        
        console.log('Published exams response:', response);
        
        if (Array.isArray(response)) {
          // Filter only published exams
          const publishedExams = response.filter(exam => exam.status === 'PUBLISHED');
          setExams(publishedExams);
        } else if (response && Array.isArray(response.exams)) {
          const publishedExams = response.exams.filter(exam => exam.status === 'PUBLISHED');
          setExams(publishedExams);
        } else {
          setExams([]);
        }
      } catch (err) {
        console.error('Error fetching published exams:', err);
        setError('Failed to load exams. Please try again later.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchAllExams();
  }, []);

  const handleStartExam = (examId) => {
    navigate(`/attend-exam/${examId}`);
  };
  
  const handleSearch = (event) => {
    setSearchTerm(event.target.value);
  };
  
  const getQuestionCount = (exam) => {
    if (exam.sections && exam.sections.mcqs) {
      return exam.sections.mcqs.length;
    }
    return '?';
  };
  
  // Filter exams based on search term
  const filteredExams = exams.filter(exam => 
    exam.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    exam.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress size={60} />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'start', sm: 'center' }, mb: 3, gap: 2 }}>
        <Typography variant="h4" gutterBottom sx={{ mb: { sm: 0 } }}>
          All Available Exams
        </Typography>
        
        <TextField
          placeholder="Search exams..."
          variant="outlined"
          size="small"
          value={searchTerm}
          onChange={handleSearch}
          sx={{ width: { xs: '100%', sm: '300px' } }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search />
              </InputAdornment>
            ),
          }}
        />
      </Box>
      
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}
      
      {exams.length > 0 ? (
        <>
          {filteredExams.length > 0 ? (
            <Grid container spacing={3}>
              {filteredExams.map((exam) => (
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
                      
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2, minHeight: '40px' }}>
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
                          Questions: {getQuestionCount(exam)}
                        </Typography>
                      </Box>
                      
                      {exam.publishedAt && (
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                          <EventNote fontSize="small" color="action" sx={{ mr: 1 }} />
                          <Typography variant="body2">
                            Published: {new Date(exam.publishedAt).toLocaleDateString()}
                          </Typography>
                        </Box>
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
            <Alert severity="info">
              No exams match your search criteria. Try a different search term.
            </Alert>
          )}
        </>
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
            No Exams Available
          </Typography>
          
          <Typography variant="body1" color="text.secondary" align="center" sx={{ mb: 3 }}>
            There are currently no exams available. Please check back later.
          </Typography>
        </Box>
      )}
    </Container>
  );
};

export default AllExam;
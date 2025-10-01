import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../../config/api";
import { EndPOINTS } from "../../config/endpoints";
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
  Divider,
  Chip,
  Pagination,
  LinearProgress,
  Paper
} from '@mui/material';
import { School, Timer, Assignment, EventNote, AccessTime, Check, Warning, PlayArrow, InfoOutlined } from '@mui/icons-material';

const ExamList = () => {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const navigate = useNavigate();

  useEffect(() => {
    fetchExams(page);
  }, [page]);

  const fetchExams = async (currentPage) => {
    try {
      setLoading(true);
      
      // Get session ID for authorization
      const sessionId = localStorage.getItem('sessionId');
      if (!sessionId) {
        setError('You need to be logged in to view exams');
        setLoading(false);
        return;
      }
      
      // Use the proper endpoint object format
      const response = await apiRequest(
        {
          url: `${EndPOINTS.examFetch.url}?page=${currentPage}&limit=10`,
          method: EndPOINTS.examFetch.method
        }, 
        null, 
        {
          headers: {
            'Authorization': sessionId
          }
        }
      );
      
      console.log("Exams Response: ", response);
      
      // Handle paginated response format
      if (response && response.exams && Array.isArray(response.exams)) {
        setExams(response.exams);
        setTotalPages(response.totalPages || 1);
      } else if (Array.isArray(response)) {
        // Fallback for older API format
        setExams(response);
      } else {
        console.error("Unexpected response format:", response);
        setError("Unexpected data format received from server");
      }
    } catch (error) {
      console.error('Error fetching exams:', error);
      setError('Failed to load exams. Please try again later.');
    } finally {
      setLoading(false);
    }
  };
  
  const handleRedirect = () => {  
    navigate("/admin");  
  };

  const handlePageChange = (event, value) => {
    setPage(value);
  };

  const getQuestionCount = (exam) => {
    if (exam.sections && exam.sections.mcqs) {
      return exam.sections.mcqs.length;
    }
    
    return '?';
  };

  if (loading && exams.length === 0) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress size={60} />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography variant="h4" fontWeight="medium">
          All Exams
        </Typography>
        
        <Button 
          variant="contained"
          onClick={handleRedirect}
        >
          Return to Admin Dashboard
        </Button>
      </Box>
      
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}
      
      {exams.length === 0 ? (
        <Alert severity="info">
          No exams available.
        </Alert>
      ) : (
        <>
          {loading && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
              <CircularProgress size={30} />
            </Box>
          )}
          
          <Grid container spacing={3}>
            {exams.map((exam) => {
              // Calculate if the user has passed the exam
              const bestPercentage = exam.userStatus?.bestPercentage || 0;
              const hasPassed = bestPercentage >= (exam.passingScore || 60);
              const isInProgress = exam.userStatus?.inProgress || false;
              const attemptCount = exam.userStatus?.attemptCount || 0;
              const maxAttempts = exam.maxAttempts || 3;
              const remainingAttempts = maxAttempts - attemptCount;
              const canAttempt = exam.userStatus?.canAttempt !== false && remainingAttempts > 0;
              
              return (
                <Grid item key={exam._id} xs={12} sm={6} md={4}>
                  <Card 
                    sx={{ 
                      height: '100%', 
                      display: 'flex', 
                      flexDirection: 'column',
                      transition: 'transform 0.2s ease-in-out',
                      '&:hover': {
                        transform: 'translateY(-5px)',
                        boxShadow: '0 8px 16px rgba(0,0,0,0.1)'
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
                        <Assignment fontSize="small" color="action" sx={{ mr: 1 }} />
                        <Typography variant="body2">
                          Questions: {getQuestionCount(exam)}
                        </Typography>
                      </Box>
                      
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                        <EventNote fontSize="small" color="action" sx={{ mr: 1 }} />
                        <Typography variant="body2">
                          Created: {new Date(exam.createdAt).toLocaleDateString()}
                        </Typography>
                      </Box>
                      
                      <Box sx={{ display: 'flex', justifyContent: 'flex-start', mt: 1 }}>
                        <Chip 
                          label={exam.status}
                          color={exam.status === 'PUBLISHED' ? 'success' : 'primary'}
                          size="small"
                          variant="outlined"
                        />
                      </Box>
                    </CardContent>
                    
                    <CardActions>
                      <Button 
                        component={Link} 
                        to={`/exam/${exam._id}`} 
                        variant="contained" 
                        color="primary"
                        fullWidth
                      >
                        View Details
                      </Button>
                    </CardActions>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
          
          {/* Pagination controls */}
          {totalPages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
              <Pagination 
                count={totalPages} 
                page={page} 
                onChange={handlePageChange} 
                color="primary" 
                showFirstButton 
                showLastButton
              />
            </Box>
          )}
        </>
      )}
    </Container>
  );
};

export default ExamList;

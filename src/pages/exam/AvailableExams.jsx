import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Grid,
  Tabs,
  Tab,
  Alert,
  CircularProgress,
  TextField,
  InputAdornment,
  Button,
  Card,
  CardContent,
  Chip,
  Fade,
  Paper,
  Tooltip,
  Divider,
  useTheme,
  useMediaQuery
} from '@mui/material';
import {
  Search,
  FilterAlt,
  School,
  Event,
  AccessTime,
  CheckCircle,
  Upcoming,
  PendingActions,
  ArrowBack,
  Check,
  Assignment,
  Assessment,
  Warning,
  PlayArrow,
  InfoOutlined,
  Refresh,
  Edit,
  Delete,
  Publish,
  Visibility,
  Settings,
  UnpublishedOutlined
} from '@mui/icons-material';
import ExamCard from '../../components/ExamCard';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { apiRequest } from '../../config/api';
import { EndPOINTS } from '../../config/endpoints';
import { useSnackbar } from 'notistack';
import { LinearProgress } from '@mui/material';
import examApi from '../../api/examApi';
import examAttendanceApi from '../../api/examAttendanceApi';

const AvailableExams = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tabValue, setTabValue] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [showPublishStatus, setShowPublishStatus] = useState(0); // 0: All, 1: Published, 2: Unpublished
  const [statsData, setStatsData] = useState({
    total: 0,
    current: 0,
    completed: 0,
    upcoming: 0,
    approved: 0
  });
  const { enqueueSnackbar } = useSnackbar();
  const location = useLocation();
  
  // Get location state for exam completion
  const [fromExamCompletion, setFromExamCompletion] = useState(false);
  const [completedExamId, setCompletedExamId] = useState(null);

  // Force fresh user data from localStorage on each render
  const userData = localStorage.getItem('user');
  const user = userData ? JSON.parse(userData) : null;
  const isAdmin = user?.role === 'admin';
  
  console.log("AvailableExams Admin Check:", { 
    userData, 
    userObj: user, 
    role: user?.role, 
    isAdmin 
  });

  useEffect(() => {
    const fetchExams = async () => {
      try {
        setLoading(true);
        const sessionId = localStorage.getItem("sessionId");
        
        if (!sessionId) {
          setError('Authentication required. Please log in again.');
          navigate('/login');
          return;
        }
        
        // Create an array to store all exams
        let allExams = [];
        
        // Check if coming from exam results page with completion data
        if (location.state?.fromExamCompletion) {
          setFromExamCompletion(true);
          setCompletedExamId(location.state.completedExamId);
          console.log("Returning from completed exam:", location.state);
        }
        
        // Fetch exams using the examApi
        try {
          const response = await examApi.getAvailableExams();
          
          console.log('AvailableExams - API response:', response);
          
          if (response && response.data && response.data.exams) {
            allExams = response.data.exams;
          }
          
          console.log(`AvailableExams - Loaded ${allExams.length} exams`);
          
          // If we have a completedExamId (from state or event), update its status
          if (completedExamId) {
            try {
              // Get the specific exam status
              const examStatusResponse = await examAttendanceApi.getExamStatus(completedExamId);
              if (examStatusResponse && examStatusResponse.data) {
                // Find and update the exam in our array
                allExams = allExams.map(exam => {
                  if (exam._id === completedExamId) {
                    return {
                      ...exam,
                      userStatus: {
                        ...exam.userStatus,
                        ...examStatusResponse.data.userStatus,
                        // Force the attemptCount to at least 1 if we've completed the exam
                        attemptCount: Math.max(1, examStatusResponse.data.userStatus?.attemptCount || 0),
                        completed: true,
                        inProgress: false
                      }
                    };
                  }
                  return exam;
                });
              }
            } catch (statusError) {
              console.error('Error fetching specific exam status:', statusError);
            }
          }
        } catch (error) {
          console.error('Error fetching exams:', error);
          setError('Failed to load exams. Please try again later.');
          return;
        }
        
        // Debug log the status breakdown
        const statusBreakdown = allExams.reduce((acc, exam) => {
          const status = exam.status || 'undefined';
          acc[status] = (acc[status] || 0) + 1;
          return acc;
        }, {});
        
        console.log("AvailableExams - Final exams status breakdown:", statusBreakdown);
        
        // Filter and identify all approved exams
        const approvedExams = allExams.filter(exam => exam.status === "APPROVED");
        console.log(`AvailableExams - Found ${approvedExams.length} approved exams in final list:`, 
          approvedExams.map(e => ({
            id: e._id,
            title: e.title,
            status: e.status,
            isPublished: e.isPublished
          }))
        );
        
        // Update state with all exams
        setExams(allExams);
        
        // Calculate stats data
        const stats = {
          total: allExams.length,
          current: 0,
          completed: 0,
          upcoming: 0,
          approved: approvedExams.length
        };
        
        allExams.forEach(exam => {
          const status = getExamStatus(exam);
          if (status === "current") stats.current++;
          if (status === "completed") stats.completed++;
          if (status === "upcoming") stats.upcoming++;
        });
        
        setStatsData(stats);
        
      } catch (error) {
        console.error('Error in exam fetching process:', error);
        setError('Failed to load exams. Please try again later.');
        if (error.response && error.response.status === 401) {
          navigate('/login');
        }
      } finally {
        setLoading(false);
        // Reset completion flags after fetch
        setFromExamCompletion(false);
      }
    };

    fetchExams();
    
    // Listen for exam submission events
    const handleExamSubmitted = (event) => {
      console.log("Exam submitted event detected:", event.detail);
      // Set the completedExamId and force a re-fetch
      if (event.detail && event.detail.submitted) {
        // If we have the examId in the event, use it
        if (event.detail.examId) {
          setCompletedExamId(event.detail.examId);
          setFromExamCompletion(true);
          // Save last completed exam ID to localStorage for persistence
          localStorage.setItem('lastCompletedExamId', event.detail.examId);
          // Trigger a re-fetch
          enqueueSnackbar('Updating exam status...', { variant: 'info' });
          fetchExams();
        }
      }
    };
    
    // Add event listener for exam submission
    document.addEventListener('examSubmitted', handleExamSubmitted);
    
    // Also check localStorage for a recently completed exam
    const recentlyCompletedId = localStorage.getItem('lastCompletedExamId');
    if (recentlyCompletedId && !completedExamId) {
      setCompletedExamId(recentlyCompletedId);
      setFromExamCompletion(true);
    }
    
    // Cleanup
    return () => {
      document.removeEventListener('examSubmitted', handleExamSubmitted);
    };
  }, [navigate, completedExamId, location.state]);

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const handleSearchChange = (event) => {
    setSearchTerm(event.target.value);
  };

  const handleDeleteExam = async (examId) => {
    if (!window.confirm('Are you sure you want to delete this exam? This action cannot be undone.')) {
      return;
    }
    
    try {
      setLoading(true);
      
      await examApi.deleteExam(examId);
      
      setExams(exams.filter(exam => exam._id !== examId));
      
      // Update stats
      const updatedExams = exams.filter(exam => exam._id !== examId);
      const stats = {
        total: updatedExams.length,
        current: 0,
        completed: 0,
        upcoming: 0,
        approved: updatedExams.filter(exam => exam.status === "APPROVED").length
      };
      
      updatedExams.forEach(exam => {
        const status = getExamStatus(exam);
        if (status === "current") stats.current++;
        if (status === "completed") stats.completed++;
        if (status === "upcoming") stats.upcoming++;
      });
      
      setStatsData(stats);
      
      enqueueSnackbar('Exam deleted successfully', { variant: 'success' });
    } catch (error) {
      console.error('Error deleting exam:', error);
      enqueueSnackbar('Failed to delete exam. Please try again later.', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleEditExam = (examId) => {
    navigate(`/edit-exam/${examId}`);
  };

  const handlePublishExam = async (examId) => {
    try {
      setLoading(true);
      
      await examApi.publishExam(examId);
      
      // Update the exam status in the UI
      setExams(exams.map(exam => {
        if (exam._id === examId) {
          return { ...exam, isPublished: true };
        }
        return exam;
      }));
      
      enqueueSnackbar('Exam published successfully', { variant: 'success' });
    } catch (error) {
      console.error('Error publishing exam:', error);
      enqueueSnackbar('Failed to publish exam. Please try again later.', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleUnpublishExam = async (examId) => {
    try {
      setLoading(true);
      
      await examApi.unpublishExam(examId);
      
      // Update the exam status in the UI
      setExams(exams.map(exam => {
        if (exam._id === examId) {
          return { ...exam, isPublished: false };
        }
        return exam;
      }));
      
      enqueueSnackbar('Exam unpublished successfully', { variant: 'success' });
    } catch (error) {
      console.error('Error unpublishing exam:', error);
      enqueueSnackbar('Failed to unpublish exam. Please try again later.', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleManageExam = (examId) => {
    navigate(`/exam/${examId}/questions`);
  };

  const getExamStatus = (exam) => {
    const now = new Date();
    const startDate = new Date(exam.startDate);
    const endDate = new Date(exam.endDate);

    if (exam.completed) {
      return "completed";
    } else if (now < startDate) {
      return "upcoming";
    } else if (now >= startDate && now <= endDate) {
      return "current";
    } else if (now > endDate) {
      return "expired";
    }
    return "unknown";
  };

  // Helper function to check if an exam is published (same as in ExamCard)
  const isExamPublished = (exam) => {
    // Check for various ways the backend might represent published status
    if (exam.status === "PUBLISHED") return true;
    if (exam.isPublished === true) return true;
    if (exam.published === true) return true;
    return false;
  };

  const getStatusChip = (status) => {
    switch (status) {
      case 'current':
        return <Chip 
          label="Active" 
          color="success" 
          size="small" 
          icon={<CheckCircle fontSize="small" />}
        />;
      case 'upcoming':
        return <Chip 
          label="Upcoming" 
          color="primary" 
          size="small" 
          icon={<Upcoming fontSize="small" />}
        />;
      case 'completed':
      case 'expired':
        return <Chip 
          label="Completed" 
          color="default" 
          size="small" 
          icon={<PendingActions fontSize="small" />}
        />;
      default:
        return null;
    }
  };

  const filteredExams = exams.filter((exam) => {
    // First, apply search filter
    const matchesSearch = exam.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          exam.description?.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (!matchesSearch) return false;
    
    // Next, apply tab filter (time status or approval status)
    if (tabValue === 1) {
      // Active exams
      if (getExamStatus(exam) !== "current") return false;
    } 
    else if (tabValue === 2) {
      // Completed exams
      if (getExamStatus(exam) !== "completed") return false;
    } 
    else if (tabValue === 3) {
      // Upcoming exams
      if (getExamStatus(exam) !== "upcoming") return false;
    }
    else if (tabValue === 4) {
      // Approved exams tab - this is the dedicated approved exams tab
      if (exam.status !== "APPROVED") return false;
      
      // Log that we're showing this approved exam (for debugging)
      console.log("Showing approved exam:", exam.title, exam._id);
    }
    
    // Finally, apply publication status filter (for admin)
    if (showPublishStatus === 1) {
      // Published only
      return isExamPublished(exam);
    }
    else if (showPublishStatus === 2) {
      // Unpublished only (must be approved but not published)
      return !isExamPublished(exam) && exam.status === "APPROVED";
    }
    
    // If we get here, show the exam
    return true;
  });

  const statsCards = [
    { title: 'Total Exams', count: statsData.total, icon: <School fontSize="large" color="primary" /> },
    { title: 'Active', count: statsData.current, icon: <CheckCircle fontSize="large" color="success" /> },
    { title: 'Completed', count: statsData.completed, icon: <PendingActions fontSize="large" color="default" /> },
    { title: 'Upcoming', count: statsData.upcoming, icon: <Upcoming fontSize="large" color="info" /> },
    { title: 'Approved', count: statsData.approved, icon: <CheckCircle fontSize="large" color="primary" /> }
  ];

  const handleRefresh = () => {
    enqueueSnackbar('Refreshing exam data...', { variant: 'info' });
    // Try to find a recently completed exam from localStorage
    const recentlyCompletedId = localStorage.getItem('lastCompletedExamId');
    if (recentlyCompletedId) {
      setCompletedExamId(recentlyCompletedId);
      setFromExamCompletion(true);
    }
  };

  if (loading) {
  return (
      <Container maxWidth="lg" sx={{ mt: 8, textAlign: 'center' }}>
        <CircularProgress size={60} thickness={4} />
        <Typography variant="h6" sx={{ mt: 2 }}>
          Loading available exams...
          </Typography>
      </Container>
    );
  }
  
  if (error) {
    return (
      <Container maxWidth="lg" sx={{ mt: 8 }}>
        <Alert severity="error" sx={{ mb: 4 }}>
          {error}
        </Alert>
        <Button 
          variant="contained" 
          color="primary" 
          onClick={() => {
            fetchExams();
            enqueueSnackbar('Retrying to load available exams', { variant: 'info' });
          }}
          startIcon={<Refresh />}
        >
          Try Again
        </Button>
      </Container>
    );
  }
  
  if (exams.length === 0) {
    return (
      <Container maxWidth="lg" sx={{ mt: 8 }}>
        <Paper elevation={2} sx={{ p: 4, textAlign: 'center' }}>
          <InfoOutlined sx={{ fontSize: 60, color: '#9e9e9e', mb: 2 }} />
          <Typography variant="h5" gutterBottom>
            No Exams Available
          </Typography>
          <Typography variant="body1" color="textSecondary" paragraph>
            There are currently no exams available for you to take.
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Please check back later or contact your administrator if you believe this is an error.
          </Typography>
        </Paper>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 8 }}>
      <Box sx={{ mb: 6 }}>
        <Typography variant="h4" component="h1" gutterBottom color="primary">
          Available Exams
        </Typography>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="body1" color="textSecondary">
            Browse and attempt the exams available to you. Keep track of your attempts and scores.
          </Typography>
          <Button 
            variant="outlined" 
            startIcon={<Refresh />}
            onClick={handleRefresh}
          >
            Refresh
          </Button>
        </Box>
      </Box>

      <Grid container spacing={4}>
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
            <Grid item xs={12} md={6} key={exam._id}>
              <Card 
                elevation={3} 
                sx={{ 
                height: '100%', 
                display: 'flex',
                flexDirection: 'column',
                transition: 'transform 0.2s, box-shadow 0.2s',
                '&:hover': {
                    transform: 'translateY(-5px)',
                    boxShadow: '0 10px 20px rgba(0,0,0,0.1)'
                  }
                }}
              >
                <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                    <Typography variant="h5" component="h2" gutterBottom>
                      {exam.title}
                    </Typography>
                    
                    {hasPassed && (
                      <Chip 
                        icon={<Check />} 
                        label="Passed" 
                        color="success" 
                        size="small"
                      />
                    )}
                    
                    {isInProgress && (
                      <Chip 
                        label="In Progress" 
                        color="warning" 
                        size="small"
                      />
                    )}
        </Box>
        
                  <Typography variant="body2" color="textSecondary" paragraph sx={{ mb: 3 }}>
                    {exam.description}
                  </Typography>
                  
                  <Divider sx={{ my: 2 }} />
                  
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 3 }}>
                    <Chip 
                      icon={<AccessTime />}
                      label={`${exam.duration} minutes`}
                      variant="outlined"
                      size="small"
                    />
                    <Chip 
                      icon={<Assignment />}
                      label={`${exam.totalQuestions} Questions`}
                      variant="outlined"
                      size="small"
                    />
                    <Chip 
                      icon={<Assessment />}
                      label={`Pass: ${exam.passingScore || 60}%`}
            variant="outlined"
            size="small"
                    />
                  </Box>
                  
                  {attemptCount > 0 && (
                    <Box sx={{ mb: 3 }}>
                      <Typography variant="body2" gutterBottom>
                        Attempts: {attemptCount}/{maxAttempts}
                      </Typography>
                      <LinearProgress 
                        variant="determinate" 
                        value={(attemptCount / maxAttempts) * 100}
                        sx={{ 
                          height: 8, 
                          borderRadius: 4,
                          bgcolor: '#e0e0e0',
                          '& .MuiLinearProgress-bar': {
                            bgcolor: remainingAttempts > 0 ? '#2196f3' : '#f44336'
                          }
                        }}
                      />
                      
                      {bestPercentage > 0 && (
                        <Box sx={{ mt: 2, display: 'flex', alignItems: 'center' }}>
                          <Typography variant="body2" sx={{ mr: 1 }}>
                            Best Score:
                          </Typography>
                          <Chip 
                            label={`${bestPercentage}%`}
                            color={hasPassed ? "success" : "default"}
                            size="small"
                          />
                        </Box>
                      )}
                    </Box>
                  )}
                  
                  <Box sx={{ mt: 'auto' }}>
                    {isAdmin && (
                      <Box sx={{ mb: 2, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                        <Button
                          size="small"
                          variant="outlined"
                          color="primary"
                          startIcon={<Edit />}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleEditExam(exam._id);
                          }}
                        >
                          Edit
                        </Button>
                        
                        <Button
                          size="small"
                          variant="outlined"
                          color="secondary"
                          startIcon={<Settings />}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleManageExam(exam._id);
                          }}
                        >
                          Manage
                        </Button>
                        
                        {isExamPublished(exam) ? (
                          <Button
                            size="small"
                            variant="outlined"
                            color="warning"
                            startIcon={<UnpublishedOutlined />}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleUnpublishExam(exam._id);
                            }}
                          >
                            Unpublish
                          </Button>
                        ) : (
                          <Button
                            size="small"
                            variant="outlined"
                            color="success"
                            startIcon={<Publish />}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handlePublishExam(exam._id);
                            }}
                          >
                            Publish
                          </Button>
                        )}
                        
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          startIcon={<Delete />}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleDeleteExam(exam._id);
                          }}
                        >
                          Delete
                        </Button>
          </Box>
                    )}
                    
                    {isInProgress ? (
                      <Button
                        component={Link}
                        to={`/exams/attend/${exam._id}`}
                        variant="contained"
                        color="warning"
                        fullWidth
                        startIcon={<Refresh />}
                      >
                        Continue Exam
                      </Button>
                    ) : canAttempt ? (
                      <Button
                        component={Link}
                        to={`/exams/attend/${exam._id}${attemptCount > 0 ? '?newAttempt=true' : ''}`}
                        variant="contained"
                        color="primary"
                        fullWidth
                        startIcon={<PlayArrow />}
                      >
                        {attemptCount > 0 ? `Attempt Again (${remainingAttempts} left)` : 'Start Exam'}
                      </Button>
                    ) : (
                      <Button
                        disabled
                        variant="outlined"
                        fullWidth
                        color="error"
                        startIcon={<Warning />}
                      >
                        {hasPassed ? 'Exam Passed ✓' : `No Attempts Remaining`}
                      </Button>
                    )}
                    
                    {attemptCount > 0 && (
            <Button 
                        component={Link}
                        to={`/exam-results/${exam._id}`}
                        variant="text"
                        color="primary"
                        fullWidth
                        sx={{ mt: 1 }}
                      >
                        View Past Results
            </Button>
          )}
        </Box>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>
    </Container>
  );
};

export default AvailableExams;

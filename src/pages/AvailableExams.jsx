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
  ArrowBack
} from '@mui/icons-material';
import ExamCard from '../components/ExamCard';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../config/api';
import { EndPOINTS } from '../config/endpoints';

const AvailableExams = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tabValue, setTabValue] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [statsData, setStatsData] = useState({
    total: 0,
    current: 0,
    completed: 0,
    upcoming: 0
  });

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
        
        const response = await apiRequest(EndPOINTS.examFetch, null, {
          headers: {
            Authorization: sessionId
          }
        });
        
        console.log('AvailableExams - API response raw:', response);
        
        let examsList = [];
        
        if (Array.isArray(response)) {
          examsList = response;
          console.log("AvailableExams - Loaded exams from array:", response.length);
        } else if (response && response.exams && Array.isArray(response.exams)) {
          examsList = response.exams;
          console.log("AvailableExams - Loaded exams from response.exams:", response.exams.length);
          console.log("AvailableExams - First exam structure:", response.exams[0]);
        } else {
          console.error("AvailableExams - Unexpected response format:", response);
          examsList = [];
        }
        
        setExams(examsList);
        
        // Calculate stats data
        const stats = {
          total: examsList.length,
          current: 0,
          completed: 0,
          upcoming: 0
        };
        
        examsList.forEach(exam => {
          const status = getExamStatus(exam);
          if (status === "current") stats.current++;
          if (status === "completed") stats.completed++;
          if (status === "upcoming") stats.upcoming++;
        });
        
        setStatsData(stats);
        
      } catch (error) {
        console.error('Error fetching exams:', error);
        setError('Failed to load exams. Please try again later.');
        if (error.response && error.response.status === 401) {
          navigate('/login');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchExams();
    
    // Add console log to verify admin status
    console.log("Admin status in AvailableExams:", { 
      isAdmin, 
      userRole: user?.role, 
      user 
    });
  }, [navigate]);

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
      const sessionId = localStorage.getItem("sessionId");
      
      if (!sessionId) {
        setError('Authentication required. Please log in again.');
        navigate('/login');
        return;
      }
      
      await apiRequest(EndPOINTS.deleteExam(examId), null, {
        headers: {
          Authorization: sessionId
        }
      });
      
      setExams(exams.filter(exam => exam._id !== examId));
      
      // Update stats
      const updatedExams = exams.filter(exam => exam._id !== examId);
      const stats = {
        total: updatedExams.length,
        current: 0,
        completed: 0,
        upcoming: 0
      };
      
      updatedExams.forEach(exam => {
        const status = getExamStatus(exam);
        if (status === "current") stats.current++;
        if (status === "completed") stats.completed++;
        if (status === "upcoming") stats.upcoming++;
      });
      
      setStatsData(stats);
      
      alert('Exam deleted successfully');
    } catch (error) {
      console.error('Error deleting exam:', error);
      setError('Failed to delete exam. Please try again later.');
    } finally {
      setLoading(false);
    }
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
    const matchesSearch = exam.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          exam.description?.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (!matchesSearch) return false;
    
    const status = getExamStatus(exam);
    
    if (tabValue === 0) return true; // All exams
    if (tabValue === 1) return status === "current"; // Current exams
    if (tabValue === 2) return status === "completed"; // Completed exams
    if (tabValue === 3) return status === "upcoming"; // Upcoming exams
    
    return true;
  });

  const statsCards = [
    { title: 'Total Exams', count: statsData.total, icon: <School fontSize="large" color="primary" /> },
    { title: 'Active', count: statsData.current, icon: <CheckCircle fontSize="large" color="success" /> },
    { title: 'Completed', count: statsData.completed, icon: <PendingActions fontSize="large" color="default" /> },
    { title: 'Upcoming', count: statsData.upcoming, icon: <Upcoming fontSize="large" color="info" /> }
  ];

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      {/* Header Section */}
      <Box sx={{ 
        mb: 4, 
        display: 'flex', 
        flexDirection: isMobile ? 'column' : 'row',
        justifyContent: 'space-between', 
        alignItems: isMobile ? 'flex-start' : 'center',
        gap: 2
      }}>
        <Box>
          <Typography variant="h4" fontWeight="bold" color="primary.main">
            Available Exams
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mt: 0.5 }}>
            Browse and start your examinations
          </Typography>
        </Box>
        
        <Button 
          variant="outlined" 
          color="primary" 
          onClick={() => navigate('/exam-dashboard')}
          startIcon={<ArrowBack />}
          sx={{ alignSelf: isMobile ? 'flex-start' : 'center' }}
        >
          Back to Exam Dashboard
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Stats Cards */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        {statsCards.map((stat, index) => (
          <Grid item xs={6} md={3} key={index}>
            <Fade in={!loading} timeout={500 + (index * 100)}>
              <Paper elevation={2} sx={{ 
                p: 2, 
                height: '100%', 
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                borderRadius: 2,
                transition: 'transform 0.2s, box-shadow 0.2s',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: 4
                }
              }}>
                <Box sx={{ mb: 1 }}>{stat.icon}</Box>
                <Typography variant="h5" fontWeight="bold">{stat.count}</Typography>
                <Typography variant="body2" color="text.secondary">{stat.title}</Typography>
              </Paper>
            </Fade>
          </Grid>
        ))}
      </Grid>

      {/* Search Bar and Filter */}
      <Paper elevation={1} sx={{ mb: 3, p: 2, borderRadius: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <FilterAlt color="primary" />
          <Typography variant="body1" fontWeight="medium">Filter Exams</Typography>
        </Box>
        
        <Divider sx={{ my: 1.5 }} />
        
        <Box sx={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: 2 }}>
          <TextField
            fullWidth
            variant="outlined"
            size="small"
            placeholder="Search exams by title or description..."
            value={searchTerm}
            onChange={handleSearchChange}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
            }}
          />
          
          <Box sx={{ 
            display: 'flex', 
            alignItems: 'center',
            minWidth: isMobile ? 'auto' : '300px',
            overflowX: 'auto',
            pb: 0.5
          }}>
            <Tabs 
              value={tabValue} 
              onChange={handleTabChange}
              variant="scrollable"
              scrollButtons="auto"
              allowScrollButtonsMobile
              sx={{
                minHeight: 'unset',
                '& .MuiTab-root': {
                  minHeight: 'unset',
                  py: 1
                }
              }}
            >
              <Tab label="All Exams" />
              <Tab label="Active" />
              <Tab label="Completed" />
              <Tab label="Upcoming" />
            </Tabs>
          </Box>
        </Box>
      </Paper>

      {/* Exams Grid */}
      {loading ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 8 }}>
          <CircularProgress size={60} thickness={4} />
          <Typography variant="h6" sx={{ mt: 2, fontWeight: 'medium' }}>Loading exams...</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Please wait while we fetch available exams
          </Typography>
        </Box>
      ) : filteredExams.length > 0 ? (
        <Grid container spacing={3}>
          {filteredExams.map((exam, index) => (
            <Grid item xs={12} sm={6} lg={4} key={exam._id}>
              <Fade in={true} timeout={300 + (index * 100)}>
                <div>
                  <ExamCard
                    exam={exam}
                    handleDelete={isAdmin ? handleDeleteExam : undefined}
                    showDeleteButton={isAdmin}
                  />
                </div>
              </Fade>
            </Grid>
          ))}
        </Grid>
      ) : (
        <Box sx={{ 
          textAlign: 'center', 
          py: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <Box sx={{ 
            width: 120, 
            height: 120, 
            borderRadius: '50%', 
            bgcolor: 'background.paper',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: 3,
            boxShadow: 1
          }}>
            <School fontSize="large" color="primary" sx={{ fontSize: 60, opacity: 0.7 }} />
          </Box>
          
          <Typography variant="h5" gutterBottom fontWeight="medium">
            No exams found
          </Typography>
          
          <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 450, mx: 'auto', mb: 3 }}>
            {searchTerm ? 
              `We couldn't find any exams matching "${searchTerm}"` : 
              "There are no exams available in this category at the moment"}
          </Typography>
          
          {searchTerm && (
            <Button 
              variant="outlined" 
              onClick={() => setSearchTerm('')}
              startIcon={<FilterAlt />}
            >
              Clear Filters
            </Button>
          )}
        </Box>
      )}
    </Container>
  );
};

export default AvailableExams;

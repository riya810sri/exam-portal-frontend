import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Container, 
  Typography, 
  Box, 
  Button, 
  CircularProgress,
  Alert,
  TextField,
  InputAdornment,
  Tabs,
  Tab,
  Paper,
  Divider
} from '@mui/material';
import { Search, FilterList } from '@mui/icons-material';
import { apiRequest } from '../../config/api';
import { EndPOINTS } from '../../config/endpoints';
import '../ExamsList.css';
import ExamCard from '../../components/ExamCard';

const ExamsList = () => {
  const navigate = useNavigate();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [tabValue, setTabValue] = useState(0);

  useEffect(() => {
    const fetchExams = async () => {
      try {
        setLoading(true);
        const sessionId = localStorage.getItem("sessionId");
        const response = await apiRequest(EndPOINTS.myExams, null, {
          Authorization: sessionId,
        });
        
        setExams(response.exams || []);
      } catch (error) {
        console.error('Error fetching exams:', error);
        setError('Failed to load exams. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchExams();
  }, []);

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const handleSearchChange = (event) => {
    setSearchTerm(event.target.value);
  };

  // Filter exams based on search term and selected tab
  const filteredExams = exams.filter((exam) => {
    // Apply text search
    const matchesSearch = 
      exam.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      exam.description?.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Get exam status
    const hasPassed = exam.userStatus?.hasPassed || false;
    const hasAttempts = exam.userStatus?.attempts > 0;
    
    // Filter by tab
    if (tabValue === 1) return matchesSearch && hasPassed;        // Passed exams
    if (tabValue === 2) return matchesSearch && hasAttempts && !hasPassed; // In progress exams
    if (tabValue === 3) return matchesSearch && !hasAttempts;     // Not attempted exams
    
    // All exams (tabValue === 0)
    return matchesSearch;
  });

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={2} sx={{ p: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h4" gutterBottom>
            My Exams
          </Typography>
          <Button 
            variant="contained" 
            color="primary" 
            onClick={() => navigate('/dashboard')}
          >
            Back to Dashboard
          </Button>
        </Box>
        
        <Divider sx={{ mb: 3 }} />

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        <Box sx={{ mb: 3, color: 'white' }}>
          <TextField
            fullWidth
            variant="outlined"
            placeholder="Search exams..."
            value={searchTerm}
            onChange={handleSearchChange}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search sx={{ color: 'white' }} />
                </InputAdornment>
              ),
              sx: {
                color: 'white',
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: 'white',
                },
                '&:hover .MuiOutlinedInput-notchedOutline': {
                  borderColor: '#ccc',
                },
              },
            }}
            sx={{
              input: { color: 'white' },
            }}
          />
        </Box>

        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
          <Tabs value={tabValue} onChange={handleTabChange}>
            <Tab label="All Exams" />
            <Tab label="Passed" />
            <Tab label="In Progress" />
            <Tab label="Not Attempted" />
          </Tabs>
        </Box>

        {loading ? (
          <Box className="loading-spinner">
            <CircularProgress />
          </Box>
        ) : filteredExams.length > 0 ? (
          <div className="exams-grid">
            {filteredExams.map((exam) => (
              <ExamCard 
                key={exam._id} 
                exam={exam} 
                showDeleteButton={false} 
              />
            ))}
          </div>
        ) : (
          <Alert severity="info">
            No exams found matching your criteria.
          </Alert>
        )}
      </Paper>
    </Container>
  );
};

export default ExamsList;

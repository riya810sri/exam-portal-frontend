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
  Button
} from '@mui/material';
import { Search } from '@mui/icons-material';
import ExamCard from '../components/ExamCard';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../config/api';
import { EndPOINTS } from '../config/endpoints';

const AvailableExams = () => {
  const navigate = useNavigate()
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tabValue, setTabValue] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');

  const user = JSON.parse(localStorage.getItem('user'));
  const isAdmin = user?.isAdmin;

  useEffect(() => {
    const fetchExams = async () => {
      try {
        setLoading(true);
        const sessionId = localStorage.getItem("sessionId");
        console.log(sessionId);
        const token = localStorage.getItem('token')
        const endpointWithQuery = {
          ...EndPOINTS.examFetch,
          url: `${EndPOINTS.examFetch.url}?user=${user._id}`,
        };
        
        const response = await apiRequest(endpointWithQuery, null, {
          Authorization: sessionId,
        });
        
        // console.log("res", res);
        setExams(response);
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

  const handleDeleteExam = async (examId) => {
    try {
      setLoading(true);
      const sessionId = localStorage.getItem("sessionId");
      await apiRequest(EndPOINTS.deleteExam(examId), null, {
        Authorization: sessionId,
      });
      setExams(exams.filter(exam => exam._id !== examId));
    } catch (error) {
      console.error('Error deleting exam:', error);
      setError('Failed to delete exam. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const filteredExams = exams.filter((exam) => {
    const matchesSearch =
      exam.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      exam.description.toLowerCase().includes(searchTerm.toLowerCase());
    const now = new Date();
    const startDate = new Date(exam.startDate);
    const endDate = new Date(exam.endDate);

    if (tabValue === 1)
      return matchesSearch && now >= startDate && now <= endDate && !exam.completed;
    if (tabValue === 2) return matchesSearch && exam.completed;
    if (tabValue === 3) return matchesSearch && now < startDate;

    return matchesSearch;
  });

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Available Exams
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}
      <Button variant="contained" color="primary" sx={{ mb: 3 }} onClick={() => navigate('/exam-dashboard')}>
        Back to Exam Dashboard
      </Button>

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
          <Tab label="Current" />
          <Tab label="Completed" />
          <Tab label="Upcoming" />
        </Tabs>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <CircularProgress />
        </Box>
      ) : filteredExams.length > 0 ? (
        <Grid container spacing={3}>
          {filteredExams.map((exam) => (
            <Grid item xs={12} sm={6} md={4} key={exam._id}>
              <ExamCard
                exam={exam}
                handleDelete={handleDeleteExam}
                showDeleteButton={isAdmin}
              />
            </Grid>
          ))}
        </Grid>
      ) : (
        <Alert severity="info">No exams found matching your criteria.</Alert>
      )}
    </Container>
  );
};

export default AvailableExams;

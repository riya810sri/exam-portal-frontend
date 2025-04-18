import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
// const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || '';
import {
  Container,
  Typography,
  Box,
  TextField,
  Button,
  Paper,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormHelperText,
  Alert
} from '@mui/material';
import { apiRequest } from '../config/api';
import { EndPOINTS } from '../config/endpoints';

// ... import statements remain the same

const CreateExam = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [examData, setExamData] = useState({
    title: '',
    description: '',
    duration: 60,
    createdBy: ''
  });

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      try {
        const user = JSON.parse(userData);
        setExamData(prev => ({ ...prev, createdBy: user.id }));
      } catch (error) {
        console.error('Error parsing user data:', error);
      }
    }
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setExamData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const sessionId = localStorage.getItem('sessionId');
      
      // Get user data directly from localStorage when submitting
      const userData = localStorage.getItem('user');
      let userId = '';
      
      if (userData) {
        try {
          const user = JSON.parse(userData);
          userId = user.id || user._id; // Try both common ID formats
        } catch (error) {
          console.error('Error parsing user data:', error);
          setError('User data is missing or invalid. Please log in again.');
          setLoading(false);
          return; // Exit early if we can't get user data
        }
      }
      
      // Validate that we have a userId before proceeding
      if (!userId) {
        setError('User ID is required. Please log in again.');
        setLoading(false);
        return;
      }
      
      // Make sure to include createdBy in the request body
      const examDataToSend = {
        ...examData,
        createdBy: userId
      };
      
      console.log("Sending exam data:", examDataToSend); // Debug log
      
      const response = await apiRequest(EndPOINTS.CREATEEXAM, examDataToSend, {
        headers: {
          Authorization: sessionId, 
          'Content-Type': 'application/json'
        }
      });
      console.log("exam response " , response);

      console.log('Exam created successfully:', response);
        
      // const exams = await apiRequest(EndPOINTS.examFetch, {}, {
      //   headers: {
      //     Authorization: sessionId
      //   }
      // });
      //       console.log("Exams list:", exams);


      alert('Exam created successfully!');
      
      navigate('/exam-dashboard');
    
    } catch (error) {
      console.error('Error creating exam:', error.response?.data || error.message);
      setError(error.response?.data?.details || 'Failed to create exam. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom>
          Create New Exam
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <TextField
                name="title"
                label="Exam Title"
                value={examData.title}
                onChange={handleChange}
                fullWidth
                required
                variant="outlined"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                name="description"
                label="Description"
                value={examData.description}
                onChange={handleChange}
                fullWidth
                multiline
                rows={4}
                variant="outlined"
              />
            </Grid>

           

            <Grid item xs={12}>
              <TextField
                name="duration"
                label="Duration (minutes)"
                type="number"
                value={examData.duration}
                onChange={handleChange}
                fullWidth
                required
                variant="outlined"
                inputProps={{ min: 5 }}
              />
            </Grid>

            <Grid item xs={12}>
              <Button
                type="submit"
                variant="contained"
                color="primary"
                disabled={loading}
                fullWidth
              >
                {loading ? 'Creating...' : 'Create Exam'}
              </Button>
            </Grid>
          </Grid>
        </form>
      </Paper>
    </Container>
  );
};

export default CreateExam;

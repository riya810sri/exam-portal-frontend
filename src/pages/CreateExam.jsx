import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || '';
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

const CreateExam = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [examData, setExamData] = useState({
    title: '',
    description: '',
    duration: 60,
    createdBy: '',
     startDate: '',
      endDate: ''
  });
  
  // Fetch user ID from localStorage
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
    if (!examData.startDate || !examData.endDate) {
      setError('Start Date and End Date are required.');
      return;
    }
    if (new Date(examData.endDate) < new Date(examData.startDate)) {
      setError('End Date must be after Start Date.');
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem('token'); 
      console.log("Token from create exam ",token )
      const response = await axios.post(`${API_BASE_URL}/api/exams/`, examData,      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
);
     
      
      console.log('Exam created successfully:', response.data);
      alert('Exam created successfully!');
      navigate('/exam-dashboard');
    } catch (error) {
      console.log("Error from create exam ",error)
      console.log("Base url from exam ",API_BASE_URL);
      console.error('Error creating exam:', error);
      setError('Failed to create exam. Please try again later.');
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

            <Grid item xs={12} sm={6}>
              <TextField
                name="startDate"
                label="Start Date"
                type="date"
                value={examData.startDate}
                onChange={handleChange}
                fullWidth
                required
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                name="endDate"
                label="End Date"
                type="date"
                value={examData.endDate}
                onChange={handleChange}
                fullWidth
                required
                InputLabelProps={{ shrink: true }}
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
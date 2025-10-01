import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  TextField,
  Button,
  Paper,
  Alert,
  CircularProgress,
  Chip,
  Divider,
  InputAdornment,
  Card,
  CardContent,
  Tooltip,
  IconButton
} from '@mui/material';
import {
  Save as SaveIcon,
  ArrowBack,
  Warning as WarningIcon,
  Info as InfoIcon,
  AccessTime,
  Help,
  Edit,
  Cancel,
  CheckCircle
} from '@mui/icons-material';
import { apiRequest } from '../../config/api';
import { EndPOINTS } from '../../config/endpoints';

const EditExam = () => {
  const { examId } = useParams();
  const navigate = useNavigate();
  
  // States for component
  const [exam, setExam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    duration: '',
    passingScore: '',
    sections: {
      mcqs: [],
      shortAnswers: []
    }
  });

  // Get user info for role checking
  const user = JSON.parse(localStorage.getItem("user") || '{}');
  const isAdmin = user?.role === 'admin' || user?.isAdmin === true;
  const isTeacher = user?.role === 'teacher';
  const canEdit = isAdmin || (isTeacher && exam?.status === 'PENDING');
  
  // Check if user created this exam (for teachers)
  const isCreator = exam?.createdBy?._id === user?._id;

  useEffect(() => {
    const fetchExamDetails = async () => {
      try {
        console.log('EditExam - Fetching exam details for ID:', examId);
        setLoading(true);
        setError('');
        
        const sessionId = localStorage.getItem('sessionId');
        if (!sessionId) {
          setError('Authentication required. Please log in again.');
          navigate('/login');
          return;
        }

        const response = await apiRequest(EndPOINTS.examDetails(examId), null, {
          headers: {
            Authorization: sessionId
          }
        });

        console.log('EditExam - Exam details response:', response);
        
        setExam(response);
        setFormData({
          title: response.title || '',
          description: response.description || '',
          duration: response.duration || '',
          passingScore: response.passingScore || 0,
          sections: response.sections || { mcqs: [], shortAnswers: [] }
        });
      } catch (err) {
        console.error('EditExam - Error fetching exam details:', err);
        if (err.message?.includes('403')) {
          setError('You do not have permission to edit this exam.');
        } else {
          setError('Failed to fetch exam details. ' + (err.message || ''));
        }
      } finally {
        setLoading(false);
      }
    };

    fetchExamDetails();
  }, [examId, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const getStatusChip = (status) => {
    switch (status) {
      case 'PENDING':
        return <Chip color="warning" size="small" label="Pending" />;
      case 'APPROVED':
        return <Chip color="primary" size="small" label="Approved" />;
      case 'PUBLISHED':
        return <Chip color="success" size="small" label="Published" />;
      default:
        return <Chip color="default" size="small" label={status || 'Unknown'} />;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!canEdit) {
      setError('You do not have permission to edit this exam.');
      return;
    }
    
    try {
      setSubmitting(true);
      setError('');
      setSuccessMessage('');
      
      console.log('EditExam - Submitting update with data:', formData);
      
      const sessionId = localStorage.getItem('sessionId');
      if (!sessionId) {
        setError('Authentication required. Please log in again.');
        navigate('/login');
        return;
      }

      const response = await apiRequest(
        EndPOINTS.updateExam(examId),
        {
          title: formData.title,
          description: formData.description,
          duration: parseInt(formData.duration),
          passingScore: parseInt(formData.passingScore),
          // Only send sections if admin is editing or we're handling the specific sections
          ...(isAdmin ? { sections: formData.sections } : {})
        },
        {
          headers: {
            Authorization: sessionId,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('EditExam - Update response:', response);
      
      setSuccessMessage(response.message || 'Exam updated successfully!');
      
      // Update local state with the response data
      if (response.exam) {
        setExam(response.exam);
      }
      
      // Wait a moment before redirecting to show success message
      setTimeout(() => {
        navigate('/available-exams');
      }, 2000);
      
    } catch (err) {
      console.error('EditExam - Error updating exam:', err);
      
      if (err.response?.data) {
        const errorData = err.response.data;
        
        if (errorData.attempts) {
          setError(`Cannot update exam with existing attempts (${errorData.attempts}). Please create a new version instead.`);
        } else if (errorData.message?.includes('Cannot update exam')) {
          setError(errorData.message || 'Only pending exams can be updated by non-admin users.');
        } else if (errorData.message?.includes('Forbidden')) {
          setError('You do not have permission to edit this exam.');
        } else {
          setError('Failed to update exam: ' + (errorData.message || err.message || 'Unknown error'));
        }
      } else {
        setError('Failed to update exam. ' + (err.message || 'Please try again.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    navigate('/available-exams');
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4, textAlign: 'center' }}>
        <CircularProgress size={60} thickness={4} />
        <Typography variant="h6" sx={{ mt: 2 }}>Loading exam details...</Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 8 }}>
      {/* Header Section */}
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h4" fontWeight="bold" color="primary.main">
            Edit Exam
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mt: 0.5 }}>
            Update exam details and settings
          </Typography>
        </Box>
        <Button 
          variant="outlined" 
          color="primary" 
          onClick={handleBack}
          startIcon={<ArrowBack />}
        >
          Back to Exams
        </Button>
      </Box>

      {/* Error Alert */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Success Message */}
      {successMessage && (
        <Alert severity="success" sx={{ mb: 3 }}>
          {successMessage}
        </Alert>
      )}

      {/* Exam Status Card */}
      {exam && (
        <Card sx={{ mb: 4 }}>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">Exam Status Information</Typography>
              {getStatusChip(exam.status)}
            </Box>
            
            <Divider sx={{ mb: 2 }} />
            
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
              <Box>
                <Typography variant="body2" color="text.secondary">Created By</Typography>
                <Typography variant="body1">
                  {exam.createdBy?.firstName} {exam.createdBy?.lastName} ({exam.createdBy?.username})
                </Typography>
              </Box>
              
              <Box>
                <Typography variant="body2" color="text.secondary">Created On</Typography>
                <Typography variant="body1">
                  {new Date(exam.createdAt).toLocaleDateString()}
                </Typography>
              </Box>
              
              <Box>
                <Typography variant="body2" color="text.secondary">Last Updated</Typography>
                <Typography variant="body1">
                  {new Date(exam.updatedAt).toLocaleDateString()}
                </Typography>
              </Box>
              
              <Box>
                <Typography variant="body2" color="text.secondary">Questions</Typography>
                <Typography variant="body1">
                  {exam.sections?.mcqs?.length || 0} MCQs / {exam.sections?.shortAnswers?.length || 0} Short Answers
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>
      )}

      {/* Permission Warning for non-admin users */}
      {!isAdmin && exam?.status !== 'PENDING' && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          <AlertTitle>Editing Restricted</AlertTitle>
          Only admin users can edit approved or published exams. Teachers can only edit exams in "Pending" status.
        </Alert>
      )}

      {/* Editing Form */}
      <Paper sx={{ p: 3, mb: 4 }}>
        <form onSubmit={handleSubmit}>
          <Typography variant="h6" fontWeight="medium" sx={{ mb: 3 }}>
            Exam Details
          </Typography>
          
          <TextField
            fullWidth
            label="Exam Title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            margin="normal"
            variant="outlined"
            required
            disabled={!canEdit || submitting}
            sx={{ mb: 2 }}
          />
          
          <TextField
            fullWidth
            label="Description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            margin="normal"
            variant="outlined"
            multiline
            rows={4}
            required
            disabled={!canEdit || submitting}
            sx={{ mb: 2 }}
          />
          
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField
              label="Duration (minutes)"
              name="duration"
              type="number"
              value={formData.duration}
              onChange={handleChange}
              margin="normal"
              variant="outlined"
              required
              disabled={!canEdit || submitting}
              InputProps={{
                endAdornment: <InputAdornment position="end">minutes</InputAdornment>,
                inputProps: { min: 1 }
              }}
              sx={{ mb: 2 }}
            />
            
            <TextField
              label="Passing Score"
              name="passingScore"
              type="number"
              value={formData.passingScore}
              onChange={handleChange}
              margin="normal"
              variant="outlined"
              required
              disabled={!canEdit || submitting}
              InputProps={{
                endAdornment: <InputAdornment position="end">%</InputAdornment>,
                inputProps: { min: 0, max: 100 }
              }}
              sx={{ mb: 2 }}
            />
          </Box>
          
          <Box sx={{ mt: 3, display: 'flex', justifyContent: 'space-between' }}>
            <Button
              variant="outlined"
              color="inherit"
              onClick={handleBack}
              startIcon={<Cancel />}
              disabled={submitting}
            >
              Cancel
            </Button>
            
            <Button
              type="submit"
              variant="contained"
              color="primary"
              startIcon={submitting ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
              disabled={!canEdit || submitting}
            >
              {submitting ? 'Saving...' : 'Save Changes'}
            </Button>
          </Box>
        </form>
      </Paper>
      
      {/* Admin-only editing note */}
      <Box sx={{ display: 'flex', alignItems: 'center', mt: 2 }}>
        <InfoIcon color="info" sx={{ mr: 1 }} />
        <Typography variant="body2" color="text.secondary">
          {isAdmin 
            ? 'As an admin, you can edit all exam properties regardless of status.' 
            : isTeacher && exam?.status === 'PENDING'
              ? 'Teachers can only edit exams they created that are in "Pending" status.'
              : 'You may need higher permissions to edit this exam.'}
        </Typography>
      </Box>
    </Container>
  );
};

export default EditExam;

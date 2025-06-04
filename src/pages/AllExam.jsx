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
  Divider,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  IconButton,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle
} from '@mui/material';
import { 
  School, 
  Timer, 
  Search, 
  ArrowForward, 
  EventNote, 
  Delete, 
  Edit,
  FilterList,
  Visibility,
  Add
} from '@mui/icons-material';

const AllExam = () => {
  const navigate = useNavigate();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [examToDelete, setExamToDelete] = useState(null);

  const user = JSON.parse(localStorage.getItem('user'));
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    console.log('AllExam - Component loaded, fetching data...');
    fetchAllExams();
  }, [statusFilter]);

  const fetchAllExams = async () => {
    try {
      setLoading(true);
      const sessionId = localStorage.getItem('sessionId');
      
      if (!sessionId) {
        setError('You need to be logged in to view and manage exams');
        setLoading(false);
        return;
      }
      
      console.log('AllExam - Making API request for all exams');
      
      const response = await apiRequest(
        EndPOINTS.examFetch,
        null,
        {
          headers: {
            Authorization: sessionId
          }
        }
      );
      
      console.log('AllExam - API response received:', response);
      
      if (Array.isArray(response)) {
        const filteredExams = statusFilter === 'ALL' 
          ? response 
          : response.filter(exam => exam.status === statusFilter);
        setExams(filteredExams);
        console.log('AllExam - Filtered exams:', filteredExams.length);
      } else if (response && Array.isArray(response.exams)) {
        const filteredExams = statusFilter === 'ALL' 
          ? response.exams 
          : response.exams.filter(exam => exam.status === statusFilter);
        setExams(filteredExams);
        console.log('AllExam - Filtered exams:', filteredExams.length);
      } else {
        setExams([]);
        console.log('AllExam - No exams found in response');
      }
    } catch (err) {
      console.error('AllExam - Error fetching exams:', err);
      setError('Failed to load exams. Please try again later.');
    } finally {
      setLoading(false);
      console.log('AllExam - Data loading completed');
    }
  };

  const handleDeleteConfirm = () => {
    handleDeleteExam(examToDelete);
    setOpenDeleteDialog(false);
    setExamToDelete(null);
  };

  const handleDeleteExam = async (examId) => {
    try {
      setLoading(true);
      const sessionId = localStorage.getItem('sessionId');
      
      const response = await apiRequest(
        EndPOINTS.deleteExam(examId),
        null,
        {
          headers: {
            Authorization: sessionId
          }
        }
      );
      
      console.log('Delete exam response:', response);
      
      setExams(exams.filter(exam => exam._id !== examId));
      
      alert('Exam deleted successfully');
    } catch (err) {
      console.error('Error deleting exam:', err);
      setError(`Failed to delete exam: ${err.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleEditExam = (examId) => {
    navigate(`/exam/${examId}`);
  };

  const handleViewExam = (examId) => {
    navigate(`/exam/${examId}`);
  };

  const handleAddQuestion = (examId) => {
    navigate(`/exam/${examId}/add-question`);
  };

  const handleApproveExam = async (examId) => {
    try {
      setLoading(true);
      const sessionId = localStorage.getItem('sessionId');
      
      const response = await apiRequest(
        {
          url: `${EndPOINTS.examFetch.url}/${examId}/approve`,
          method: 'PATCH'
        },
        {},
        {
          headers: {
            Authorization: sessionId
          }
        }
      );
      
      console.log('Exam approval response:', response);
      
      setExams(exams.map(exam => 
        exam._id === examId ? { ...exam, status: 'APPROVED' } : exam
      ));
      
      alert('Exam approved successfully');
    } catch (err) {
      console.error('Error approving exam:', err);
      setError(`Failed to approve exam: ${err.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const handlePublishExam = async (examId) => {
    try {
      setLoading(true);
      const sessionId = localStorage.getItem('sessionId');
      
      const response = await apiRequest(
        {
          url: `${EndPOINTS.examFetch.url}/${examId}/publish`,
          method: 'PATCH'
        },
        {},
        {
          headers: {
            Authorization: sessionId
          }
        }
      );
      
      console.log('Exam publish response:', response);
      
      setExams(exams.map(exam => 
        exam._id === examId ? { ...exam, status: 'PUBLISHED' } : exam
      ));
      
      alert('Exam published successfully');
    } catch (err) {
      console.error('Error publishing exam:', err);
      setError(`Failed to publish exam: ${err.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (event) => {
    setSearchTerm(event.target.value);
  };
  
  const handleStatusFilterChange = (event) => {
    setStatusFilter(event.target.value);
  };
  
  const getQuestionCount = (exam) => {
    console.log('AllExam - getQuestionCount input:', exam.title || 'Unknown exam');
    
    // Check for direct totalQuestions property first (most reliable)
    if (typeof exam.totalQuestions === 'number') {
      console.log('AllExam - Found totalQuestions:', exam.totalQuestions);
      return exam.totalQuestions;
    }
    
    // Check for questionCount property
    if (typeof exam.questionCount === 'number') {
      console.log('AllExam - Found questionCount:', exam.questionCount);
      return exam.questionCount;
    }
    
    // Calculate from sections if available
    if (exam.sections) {
      const mcqsCount = exam.sections.mcqs?.length || 0;
      const shortAnswersCount = exam.sections.shortAnswers?.length || 0;
      const totalFromSections = mcqsCount + shortAnswersCount;
      
      if (totalFromSections > 0) {
        console.log('AllExam - Using sections count - MCQs:', mcqsCount, 'Short Answers:', shortAnswersCount);
        return totalFromSections;
      }
    }
    
    // Check if there's a questions array directly
    if (Array.isArray(exam.questions)) {
      console.log('AllExam - Using questions array length:', exam.questions.length);
      return exam.questions.length;
    }
    
    // If we still don't have a count, check if mcqs exists directly at the top level
    if (Array.isArray(exam.mcqs)) {
      console.log('AllExam - Using top-level mcqs array length:', exam.mcqs.length);
      return exam.mcqs.length;
    }
    
    // If nothing else works, check for questionIds array
    if (Array.isArray(exam.questionIds)) {
      console.log('AllExam - Using questionIds array length:', exam.questionIds.length);
      return exam.questionIds.length;
    }
    
    console.log('AllExam - No question count found, returning default');
    return 0; // Return 0 instead of "?" for better numeric display
  };
  
  const getStatusChipColor = (status) => {
    switch (status) {
      case 'PUBLISHED': return 'success';
      case 'APPROVED': return 'primary';
      case 'PENDING': return 'warning';
      case 'DRAFT': return 'default';
      default: return 'default';
    }
  };

  const handleCreateExam = () => {
    navigate('/exam/create-exam');
  };
  
  const filteredExams = exams.filter(exam => 
    (exam.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    exam.description?.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  if (loading && exams.length === 0) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress size={60} />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ 
        display: 'flex', 
        flexDirection: { xs: 'column', md: 'row' }, 
        justifyContent: 'space-between', 
        alignItems: { xs: 'start', md: 'center' }, 
        mb: 3, 
        gap: 2 
      }}>
        <Typography variant="h4" gutterBottom sx={{ mb: { sm: 0 } }}>
          {isAdmin ? "Manage All Exams" : "All Exams"}
        </Typography>
        
        <Box sx={{ 
          display: 'flex', 
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: 'center',
          gap: 2,
          width: { xs: '100%', md: 'auto' }
        }}>
          <TextField
            placeholder="Search exams..."
            variant="outlined"
            size="small"
            value={searchTerm}
            onChange={handleSearch}
            sx={{ width: { xs: '100%', sm: '250px' } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
            }}
          />
          
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel id="status-filter-label">Status</InputLabel>
            <Select
              labelId="status-filter-label"
              id="status-filter"
              value={statusFilter}
              label="Status"
              onChange={handleStatusFilterChange}
              startAdornment={
                <InputAdornment position="start">
                  <FilterList fontSize="small" />
                </InputAdornment>
              }
            >
              <MenuItem value="ALL">All</MenuItem>
              <MenuItem value="PUBLISHED">Published</MenuItem>
              <MenuItem value="APPROVED">Approved</MenuItem>
              <MenuItem value="PENDING">Pending</MenuItem>
              <MenuItem value="DRAFT">Draft</MenuItem>
            </Select>
          </FormControl>
        </Box>
      </Box>
      
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {loading && exams.length > 0 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 2 }}>
          <CircularProgress size={40} />
        </Box>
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
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                        <Typography variant="h6" component="h2">
                          {exam.title}
                        </Typography>
                        <Chip 
                          label={exam.status || 'PENDING'} 
                          color={getStatusChipColor(exam.status)} 
                          size="small" 
                        />
                      </Box>
                      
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
                      
                      {exam.createdAt && (
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                          <EventNote fontSize="small" color="action" sx={{ mr: 1 }} />
                          <Typography variant="body2">
                            Created: {new Date(exam.createdAt).toLocaleDateString()}
                          </Typography>
                        </Box>
                      )}
                    </CardContent>
                    
                    <CardActions sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, p: 2, pt: 0 }}>
                      {isAdmin && (
                        <>
                          <Button 
                            size="small" 
                            variant="contained"
                            color="primary"
                            onClick={() => handleEditExam(exam._id)}
                          >
                            Manage Exam
                          </Button>
                          
                          <Button 
                            size="small" 
                            variant="contained"
                            color="error"
                            onClick={() => {
                              setExamToDelete(exam._id);
                              setOpenDeleteDialog(true);
                            }}
                          >
                            Delete Exam
                          </Button>
                        </>
                      )}
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          ) : (
            <Alert severity="info">
              No exams match your search criteria. Try a different search term or filter.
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
            There are currently no exams to manage.
          </Typography>
          
        </Box>
      )}

      <Dialog
        open={openDeleteDialog}
        onClose={() => setOpenDeleteDialog(false)}
      >
        <DialogTitle>Delete Exam</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete this exam? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
          <Button onClick={handleDeleteConfirm} color="error" autoFocus>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default AllExam;
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  IconButton,
  Box,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Alert,
  Snackbar,
  Divider,
  Card,
  CardContent,
  Chip,
  Tooltip
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
  ArrowBack,
  CheckCircle,
  Help,
  AccessTime,
  Visibility,
  VisibilityOff
} from '@mui/icons-material';
import { apiRequest } from '../config/api';
import { EndPOINTS } from '../config/endpoints';

// Import API_BASE_URL from endpoints
const API_BASE_URL = import.meta.env.VITE_BACKEND_URL;

const ManageExamQuestions = () => {
  const { examId } = useParams();
  const navigate = useNavigate();
  
  // State for exam details and questions
  const [exam, setExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // State for editing a question
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [editFormData, setEditFormData] = useState({
    question: '',
    options: ['', '', '', ''],
    correctOption: 0,
    explanation: ''
  });
  
  // State for delete confirmation
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [questionToDelete, setQuestionToDelete] = useState(null);
  
  // State for notifications
  const [notification, setNotification] = useState({
    open: false,
    message: '',
    severity: 'success'
  });
  
  // State for debug export functionality
  const [exporting, setExporting] = useState(false);
  
  // Get user data to check admin status
  const userData = localStorage.getItem('user');
  const user = userData ? JSON.parse(userData) : null;
  const isAdmin = user?.role === 'admin' || user?.isAdmin === true;

  // A dedicated helper to check if an exam is published (used consistently through the app)
  const isExamPublished = (exam) => {
    // Check for various ways the backend might represent published status
    if (exam.status === "PUBLISHED") return true;
    if (exam.isPublished === true) return true;
    if (exam.published === true) return true;
    return false;
  };

  // Modified fetch function to handle both published and unpublished exams
  const fetchExamData = async () => {
    try {
      setLoading(true);
      const sessionId = localStorage.getItem("sessionId");
      
      if (!sessionId) {
        setError('Authentication required. Please log in again.');
        navigate('/login');
        return;
      }

      // Debug: Log attempt to fetch exam data
      console.log('ManageExamQuestions - Attempting to fetch exam with ID:', examId);

      // If we're admin, try using the admin endpoint first for more access
      let examResponse;
      const isUserAdmin = user?.role === 'admin' || user?.isAdmin === true;
      
      try {
        // First attempt: Try dedicated endpoint for approved exams if admin
        if (isUserAdmin) {
          console.log('Attempting to fetch exam as admin with special endpoint');
          const approvedEndpoint = {
            url: `${API_BASE_URL}/api/exams/approved/${examId}`,
            method: 'GET'
          };
          
          examResponse = await apiRequest(approvedEndpoint, null, {
            headers: {
              Authorization: sessionId
            }
          });
          
          if (examResponse) {
            console.log('Successfully fetched exam as admin with approved endpoint');
          }
        }
      } catch (error) {
        console.log('Admin-specific endpoint failed, falling back to regular endpoint', error);
      }
      
      // If admin-specific fetch failed or user is not admin, try regular endpoint
      if (!examResponse) {
        examResponse = await apiRequest(EndPOINTS.examDetails(examId), null, {
          headers: {
            Authorization: sessionId
          }
        });
      }
      
      console.log('ManageExamQuestions - Exam response:', examResponse);
      console.log('ManageExamQuestions - Exam status:', examResponse?.status);
      console.log('ManageExamQuestions - Exam isPublished:', examResponse?.isPublished);
      
      // Set the exam in state
      setExam(examResponse);

      // Extract questions from the exam response based on the actual structure
      let questionsList = [];
      
      if (examResponse?.sections?.mcqs && Array.isArray(examResponse.sections.mcqs)) {
        // If questions are in sections.mcqs array
        questionsList = examResponse.sections.mcqs;
        console.log('ManageExamQuestions - Found questions in sections.mcqs:', questionsList.length);
      } else if (examResponse?.questions && Array.isArray(examResponse.questions)) {
        // Fallback to questions array if it exists
        questionsList = examResponse.questions;
        console.log('ManageExamQuestions - Found questions in questions array:', questionsList.length);
      } else if (Array.isArray(examResponse)) {
        // If the response itself is an array of questions
        questionsList = examResponse;
        console.log('ManageExamQuestions - Response is an array of questions:', questionsList.length);
      }
      
      console.log('ManageExamQuestions - Final questions list:', questionsList);
      setQuestions(questionsList);
    } catch (error) {
      console.error('ManageExamQuestions - Error fetching exam data:', error);
      console.error('ManageExamQuestions - Error details:', {
        message: error.message,
        status: error?.response?.status,
        data: error?.response?.data
      });
      
      setError('Failed to load exam data. Please try again later.');
      if (error.response && error.response.status === 401) {
        navigate('/login');
      }
    } finally {
      setLoading(false);
    }
  };

  // Fetch exam details and questions
  useEffect(() => {
    fetchExamData();
  }, [examId, navigate]);

  // Handle opening the edit dialog
  const handleEditOpen = (question) => {
    setCurrentQuestion(question);
    
    // Format the question data for the edit form based on the actual structure
    const formData = {
      question: question.questionText || question.text || question.question || '',
      options: question.options || ['', '', ''],
      correctOption: getCorrectOptionIndex(question),
      explanation: question.explanation || ''
    };
    
    setEditFormData(formData);
    setEditDialogOpen(true);
  };

  // Helper function to determine the correct option index based on question structure
  const getCorrectOptionIndex = (question) => {
    if (typeof question.correctOption === 'number') {
      return question.correctOption;
    } else if (typeof question.correctAnswer === 'string' && Array.isArray(question.options)) {
      // If correct answer is a string, find its index in options
      return question.options.findIndex(option => option === question.correctAnswer);
    }
    return 0; // Default to first option if unable to determine
  };

  // Handle closing the edit dialog
  const handleEditClose = () => {
    setEditDialogOpen(false);
    setCurrentQuestion(null);
  };

  // Handle form changes in the edit dialog
  const handleEditFormChange = (field, value, index = null) => {
    if (field === 'options' && index !== null) {
      const newOptions = [...editFormData.options];
      newOptions[index] = value;
      setEditFormData({ ...editFormData, options: newOptions });
    } else {
      setEditFormData({ ...editFormData, [field]: value });
    }
  };

  // Handle saving edited question
  const handleSaveQuestion = async () => {
    try {
      const sessionId = localStorage.getItem("sessionId");
      
      if (!sessionId) {
        setError('Authentication required. Please log in again.');
        navigate('/login');
        return;
      }
      
      // Prepare the updated question data according to the API structure
      const updatedQuestionData = {
        questionText: editFormData.question,
        options: editFormData.options,
        correctAnswer: editFormData.options[editFormData.correctOption] // Store the actual answer text
      };
      
      console.log('Updating question:', currentQuestion._id, updatedQuestionData);
      
      // Make API request to update the question using the correct endpoint
      await apiRequest({
        url: `${API_BASE_URL}/api/questions/${currentQuestion._id}`,
        method: 'PUT'
      }, updatedQuestionData, {
        headers: {
          Authorization: sessionId
        }
      });
      
      // Update local state with the edited question
      setQuestions(questions.map(q => 
        q._id === currentQuestion._id 
          ? { 
              ...q, 
              questionText: updatedQuestionData.questionText, 
              options: updatedQuestionData.options, 
              correctAnswer: updatedQuestionData.correctAnswer
            }
          : q
      ));
      
      // Show success notification
      setNotification({
        open: true,
        message: 'Question updated successfully',
        severity: 'success'
      });
      
      // Close the edit dialog
      handleEditClose();
    } catch (error) {
      console.error('Error updating question:', error);
      setNotification({
        open: true,
        message: 'Failed to update question: ' + (error.message || 'Unknown error'),
        severity: 'error'
      });
    }
  };

  // Handle opening the delete confirmation dialog
  const handleDeleteOpen = (question) => {
    setQuestionToDelete(question);
    setDeleteDialogOpen(true);
  };

  // Handle closing the delete confirmation dialog
  const handleDeleteClose = () => {
    setDeleteDialogOpen(false);
    setQuestionToDelete(null);
  };

  // Handle deleting a question
  const handleDeleteQuestion = async () => {
    try {
      const sessionId = localStorage.getItem("sessionId");
      
      if (!sessionId) {
        setError('Authentication required. Please log in again.');
        navigate('/login');
        return;
      }
      
      console.log('Deleting question:', questionToDelete._id);
      
      // Make API request to delete the question using the correct endpoint
      await apiRequest({
        url: `${API_BASE_URL}/api/questions/${questionToDelete._id}`,
        method: 'DELETE'
      }, null, {
        headers: {
          Authorization: sessionId
        }
      });
      
      // Update local state by removing the deleted question
      setQuestions(questions.filter(q => q._id !== questionToDelete._id));
      
      // Show success notification
      setNotification({
        open: true,
        message: 'Question deleted successfully',
        severity: 'success'
      });
      
      // Close the delete dialog
      handleDeleteClose();
    } catch (error) {
      console.error('Error deleting question:', error);
      setNotification({
        open: true,
        message: 'Failed to delete question: ' + (error.message || 'Unknown error'),
        severity: 'error'
      });
    }
  };

  // Handle notification close
  const handleNotificationClose = () => {
    setNotification({ ...notification, open: false });
  };

  // Navigate to add question page
  const handleAddQuestion = () => {
    navigate(`/exam/${examId}/add-question`);
  };

  // Debug export functionality - test export endpoint
  const debugExport = async () => {
    try {
      setExporting(true);
      console.log('🔧 [DEBUG-EXPORT] Starting debug export...');
      console.log('🔧 [DEBUG-EXPORT] Exam ID:', examId);
      console.log('🔧 [DEBUG-EXPORT] Questions count:', questions.length);
      
      const sessionId = localStorage.getItem("sessionId");
      if (!sessionId) {
        console.error('❌ [DEBUG-EXPORT] No session ID found');
        setNotification({
          open: true,
          message: 'No authentication found. Please login again.',
          severity: 'error'
        });
        return;
      }
      
      console.log('✅ [DEBUG-EXPORT] Session ID found');
      console.log('🌐 [DEBUG-EXPORT] API Base URL:', API_BASE_URL);
      
      // Test the export endpoint
      const exportUrl = `${API_BASE_URL}/api/questions/export/${examId}?format=json`;
      console.log('🔗 [DEBUG-EXPORT] Testing URL:', exportUrl);
      
      const response = await fetch(exportUrl, {
        method: 'GET',
        headers: {
          'Authorization': sessionId,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('📡 [DEBUG-EXPORT] Response status:', response.status);
      console.log('📡 [DEBUG-EXPORT] Response headers:', Object.fromEntries(response.headers.entries()));
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ [DEBUG-EXPORT] Success! Response data:', data);
        
        // Download the file
        const dataStr = JSON.stringify(data, null, 2);
        const dataUri = `data:application/json;charset=utf-8,${encodeURIComponent(dataStr)}`;
        const exportFileDefaultName = `debug_export_${examId}_${new Date().toISOString().split('T')[0]}.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
        
        setNotification({
          open: true,
          message: 'Debug export successful! Check console for details.',
          severity: 'success'
        });
      } else {
        const errorText = await response.text();
        console.error('❌ [DEBUG-EXPORT] Error response:', errorText);
        setNotification({
          open: true,
          message: `Debug export failed: ${response.status} - ${errorText}`,
          severity: 'error'
        });
      }
    } catch (error) {
      console.error('❌ [DEBUG-EXPORT] Exception:', error);
      setNotification({
        open: true,
        message: `Debug export error: ${error.message}`,
        severity: 'error'
      });
    } finally {
      setExporting(false);
    }
  };

  // Go back to available exams
  const handleBack = () => {
    navigate('/available-exams');
  };

  const handlePublishExam = async () => {
    try {
      console.log("Publishing exam with ID:", examId);
      const sessionId = localStorage.getItem("sessionId");
      if (!sessionId) {
        setError('Authentication required. Please log in again.');
        navigate('/login');
        return;
      }

      // Use the correct endpoint from config with proper method (PATCH)
      await apiRequest(EndPOINTS.examPublish(examId), null, {
        headers: {
          Authorization: sessionId
        }
      });

      setExam({ ...exam, status: "PUBLISHED", isPublished: true });
      setNotification({
        open: true,
        message: 'Exam published successfully',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error publishing exam:', error);
      setNotification({
        open: true,
        message: 'Failed to publish exam: ' + (error.message || 'Unknown error'),
        severity: 'error'
      });
    }
  };

  const handleUnpublishExam = async () => {
    try {
      console.log("Unpublishing exam with ID:", examId);
      const sessionId = localStorage.getItem("sessionId");
      if (!sessionId) {
        setError('Authentication required. Please log in again.');
        navigate('/login');
        return;
      }

      // Use the correct endpoint from config with proper method (PATCH)
      await apiRequest(EndPOINTS.examUnpublish(examId), null, {
        headers: {
          Authorization: sessionId
        }
      });

      setExam({ ...exam, status: "APPROVED", isPublished: false });
      setNotification({
        open: true,
        message: 'Exam unpublished successfully',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error unpublishing exam:', error);
      setNotification({
        open: true,
        message: 'Failed to unpublish exam: ' + (error.message || 'Unknown error'),
        severity: 'error'
      });
    }
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4, textAlign: 'center' }}>
        <CircularProgress size={60} thickness={4} />
        <Typography variant="h6" sx={{ mt: 2 }}>Loading exam questions...</Typography>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>
        <Button onClick={handleBack} startIcon={<ArrowBack />}>
          Back to Available Exams
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 8 }}>
      {/* Header */}
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h4" fontWeight="bold" color="primary.main">
            Manage Exam Questions
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mt: 0.5 }}>
            {exam?.title} - Edit or delete questions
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

      {/* Exam Info Card with Publication Status */}
      {exam && (
        <Card sx={{ mb: 4, position: 'relative' }}>
          {/* Publication Status Indicator */}
          {exam.status === "PUBLISHED" || exam.isPublished ? (
            <Chip
              label="Published"
              color="info"
              size="small"
              icon={<Visibility />}
              sx={{ position: 'absolute', top: 16, right: 16 }}
            />
          ) : exam.status === "APPROVED" ? (
            <Chip
              label="Unpublished"
              color="default"
              size="small"
              icon={<VisibilityOff />}
              sx={{ position: 'absolute', top: 16, right: 16 }}
            />
          ) : null}

          <CardContent>
            <Typography variant="h5" gutterBottom>
              {exam.title}
            </Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              {exam.description}
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, my: 2 }}>
              <Chip
                icon={<AccessTime />}
                label={`${exam.duration} minutes`}
                variant="outlined"
                size="small"
              />
              <Chip
                icon={<Help />}
                label={`${questions.length} questions`}
                variant="outlined"
                size="small"
              />
              <Chip
                label={`Passing: ${exam.passingScore ?? 0}%`}
                variant="outlined"
                size="small"
              />
            </Box>

            {/* Publication Status Actions */}
            {isAdmin && (
              <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
                {exam.status === "PUBLISHED" || exam.isPublished ? (
                  <Button
                    variant="outlined"
                    color="warning"
                    onClick={handleUnpublishExam}
                    startIcon={<VisibilityOff />}
                    size="small"
                  >
                    Unpublish Exam
                  </Button>
                ) : exam.status === "APPROVED" ? (
                  <Button
                    variant="outlined"
                    color="success"
                    onClick={handlePublishExam}
                    startIcon={<Visibility />}
                    size="small"
                  >
                    Publish Exam
                  </Button>
                ) : null}
              </Box>
            )}
          </CardContent>
        </Card>
      )}

      {/* Questions Table */}
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6">Questions ({questions.length})</Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          {/* Debug Export Button - Only visible in development */}
          {import.meta.env.DEV && (
            <Button 
              variant="outlined" 
              color="warning" 
              size="small"
              onClick={debugExport}
              disabled={exporting}
            >
              {exporting ? '🔄 Testing...' : 'Export Questions'}
            </Button>
          )}
          <Button 
            variant="contained" 
            color="primary" 
            startIcon={<AddIcon />}
            onClick={handleAddQuestion}
          >
            Add New Question
          </Button>
        </Box>
      </Box>

      {questions.length > 0 ? (
        <TableContainer component={Paper} sx={{ mb: 4, borderRadius: 2, boxShadow: 2 }}>
          <Table>
            <TableHead sx={{ bgcolor: 'primary.main' }}>
              <TableRow>
                <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>No.</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Question</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Options</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Correct Answer</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {questions.map((question, index) => (
                <TableRow key={question._id} sx={{ '&:nth-of-type(odd)': { bgcolor: 'action.hover' } }}>
                  <TableCell>{index + 1}</TableCell>
                  <TableCell>{question.questionText || question.text || question.question}</TableCell>
                  <TableCell>
                    {question.options && Array.isArray(question.options) ? (
                      <ol style={{ paddingLeft: '16px', margin: 0 }}>
                        {question.options.map((option, i) => (
                          <li key={i}>{option}</li>
                        ))}
                      </ol>
                    ) : 'No options available'}
                  </TableCell>
                  <TableCell>
                    {question.correctAnswer || 
                     (question.options && question.correctOption !== undefined && 
                      question.options[question.correctOption])}
                  </TableCell>
                  <TableCell>
                    <Tooltip title="Edit Question">
                      <IconButton color="primary" onClick={() => handleEditOpen(question)}>
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete Question">
                      <IconButton color="error" onClick={() => handleDeleteOpen(question)}>
                        <DeleteIcon />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      ) : (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Typography variant="h6" gutterBottom>
            No questions added yet
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Start by adding a new question to this exam
          </Typography>
          <Button 
            variant="contained" 
            color="primary" 
            startIcon={<AddIcon />}
            onClick={handleAddQuestion}
          >
            Add First Question
          </Button>
        </Box>
      )}

      {/* Edit Question Dialog */}
      <Dialog open={editDialogOpen} onClose={handleEditClose} maxWidth="md" fullWidth>
        <DialogTitle>
          Edit Question
        </DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Question Text"
            variant="outlined"
            value={editFormData.question}
            onChange={(e) => handleEditFormChange('question', e.target.value)}
            margin="normal"
            multiline
            rows={2}
          />
          
          <Typography variant="subtitle1" sx={{ mt: 2, mb: 1 }}>
            Options
          </Typography>
          
          {editFormData.options.map((option, index) => (
            <Box key={index} sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <Typography sx={{ minWidth: '100px' }}>
                Option {index + 1}:
              </Typography>
              <TextField
                fullWidth
                variant="outlined"
                size="small"
                value={option}
                onChange={(e) => handleEditFormChange('options', e.target.value, index)}
              />
            </Box>
          ))}
          
          <FormControl fullWidth margin="normal">
            <InputLabel id="correct-option-label">Correct Answer</InputLabel>
            <Select
              labelId="correct-option-label"
              value={editFormData.correctOption}
              label="Correct Answer"
              onChange={(e) => handleEditFormChange('correctOption', e.target.value)}
            >
              {editFormData.options.map((option, index) => (
                <MenuItem key={index} value={index}>
                  Option {index + 1}: {option}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          
          <TextField
            fullWidth
            label="Explanation (Optional)"
            variant="outlined"
            value={editFormData.explanation}
            onChange={(e) => handleEditFormChange('explanation', e.target.value)}
            margin="normal"
            multiline
            rows={2}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleEditClose} color="primary">
            Cancel
          </Button>
          <Button onClick={handleSaveQuestion} color="primary" variant="contained">
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={handleDeleteClose}>
        <DialogTitle>
          Delete Question
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete this question? This action cannot be undone.
          </DialogContentText>
          {questionToDelete && (
            <Paper sx={{ mt: 2, p: 2, bgcolor: 'background.default' }}>
              <Typography variant="body2">
                <strong>Question:</strong> {questionToDelete.text || questionToDelete.question}
              </Typography>
            </Paper>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteClose} color="primary">
            Cancel
          </Button>
          <Button onClick={handleDeleteQuestion} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Notification Snackbar */}
      <Snackbar
        open={notification.open}
        autoHideDuration={6000}
        onClose={handleNotificationClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={handleNotificationClose}
          severity={notification.severity}
          sx={{ width: '100%' }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default ManageExamQuestions;
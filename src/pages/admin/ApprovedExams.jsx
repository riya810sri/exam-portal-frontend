import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  Button,
  Alert,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Stack
} from '@mui/material';
import { CheckCircle, AccessTime, EditNote, Publish } from '@mui/icons-material';
import { apiRequest } from '../../config/api';
import { EndPOINTS } from '../../config/endpoints';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';

const ApprovedExams = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [approvedExams, setApprovedExams] = useState([]);
  const [publishingExam, setPublishingExam] = useState(null);
  const sessionId = localStorage.getItem('sessionId');

  useEffect(() => {
    fetchApprovedExams();
  }, []);

  const fetchApprovedExams = async () => {
    setLoading(true);
    try {
      const response = await apiRequest(EndPOINTS.approvedExams, null, {
        headers: {
          Authorization: sessionId
        }
      });
      
      console.log("Approved exams:", response);
      setApprovedExams(response);
    } catch (error) {
      console.error("Error fetching approved exams:", error);
      setError("Failed to fetch approved exams. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const handlePublishExam = async (examId) => {
    setPublishingExam(examId);
    setError(null); // Clear previous errors
    
    try {
      console.log(`Publishing exam with ID: ${examId}`);
      
      const response = await apiRequest(
        EndPOINTS.examPublish(examId), 
        null, 
        {
          headers: {
            Authorization: sessionId
          }
        }
      );
      
      console.log("Publish response:", response);
      
      if (response && response.message) {
        // Update the exam status in the local state
        setApprovedExams(prev => 
          prev.map(exam => 
            exam._id === examId 
              ? { 
                  ...exam, 
                  status: 'PUBLISHED',
                  publishedAt: new Date().toISOString() 
                } 
              : exam
          )
        );
        
        alert(response.message || "Exam published successfully");
      } else {
        throw new Error("Unexpected response format");
      }
    } catch (err) {
      console.error("Error publishing exam:", err);
      setError(`Failed to publish exam: ${err.message || "Please try again"}`);
    } finally {
      setPublishingExam(null);
    }
  };

  const formatDate = (dateString) => {
    try {
      return format(new Date(dateString), 'MMM d, yyyy h:mm a');
    } catch (error) {
      return dateString || 'N/A';
    }
  };

  return (
    <Container maxWidth="lg" sx={{ my: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <div>
          <Typography variant="h4" gutterBottom>
            Approved Exams
          </Typography>
          <Typography variant="body1">
            All exams that have been approved and are available to students.
          </Typography>
        </div>
        <Button 
          component={Link} 
          to="/pending-exams" 
          variant="outlined"
          startIcon={<AccessTime />}
        >
          View Pending Exams
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      {loading && !error && (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {!loading && approvedExams.length === 0 && (
        <Alert severity="info">No approved exams found.</Alert>
      )}

      {!loading && approvedExams.length > 0 && (
        <TableContainer component={Paper} elevation={2}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>Exam Title</strong></TableCell>
                <TableCell><strong>Description</strong></TableCell>
                <TableCell><strong>Duration</strong></TableCell>
                <TableCell><strong>Status</strong></TableCell>
                <TableCell><strong>Approved</strong></TableCell>
                <TableCell><strong>Actions</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {approvedExams.map((exam) => (
                <TableRow key={exam._id}>
                  <TableCell>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <CheckCircle fontSize="small" color="success" />
                      <Typography>{exam.title}</Typography>
                    </Stack>
                  </TableCell>
                  <TableCell>{exam.description || 'No description'}</TableCell>
                  <TableCell>{exam.duration} minutes</TableCell>
                  <TableCell>
                    <Chip 
                      label={exam.status === 'PUBLISHED' ? 'PUBLISHED' : 'APPROVED'} 
                      color={exam.status === 'PUBLISHED' ? 'primary' : 'success'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <Stack direction="column" spacing={0.5}>
                      <Typography variant="body2">
                        {formatDate(exam.approvedAt)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        by {exam.approvedBy ? exam.approvedBy.username : 'Unknown'}
                      </Typography>
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1}>
                      {exam.status !== 'PUBLISHED' && (
                        <Button
                          variant="contained"
                          color="primary"
                          size="small"
                          startIcon={<Publish />}
                          onClick={() => handlePublishExam(exam._id)}
                          disabled={publishingExam === exam._id}
                        >
                          {publishingExam === exam._id ? 'Publishing...' : 'Publish'}
                        </Button>
                      )}
                      
                      <Button
                        variant="outlined"
                        size="small"
                        startIcon={<EditNote />}
                        component={Link}
                        to={`/admin/exams/${exam._id}/add-question`}
                      >
                        Manage Questions
                      </Button>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Container>
  );
};

export default ApprovedExams;

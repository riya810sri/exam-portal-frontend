import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Grid,
  Paper,
  Box,
  Button,
  Divider,
  Skeleton,
  Alert,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip
} from '@mui/material';
import { Check, AccessTime } from '@mui/icons-material';
import { apiRequest } from '../../config/api';
import { EndPOINTS } from '../../config/endpoints';
import { format } from 'date-fns';

const PendingExams = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pendingExams, setPendingExams] = useState([]);
  const sessionId = localStorage.getItem('sessionId');

  useEffect(() => {
    fetchPendingExams();
  }, []);

  const fetchPendingExams = async () => {
    setLoading(true);
    try {
      const response = await apiRequest(EndPOINTS.pendingExams, null, {
        headers: {
          Authorization: sessionId
        }
      });
      
      console.log("Pending exams:", response);
      setPendingExams(response);
    } catch (error) {
      console.error("Error fetching pending exams:", error);
      setError("Failed to fetch pending exams. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const handleApproveExam = async (examId) => {
    try {
      setLoading(true);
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
      
      console.log("Exam approved successfully:", response);
      
      // Remove the approved exam from the pending list
      setPendingExams(prev => prev.filter(exam => exam._id !== examId));
      
      alert("Exam approved successfully");
    } catch (err) {
      console.error("Error approving exam:", err);
      setError("Failed to approve exam. Please try again.");
    } finally {
      setLoading(false);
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
      <Typography variant="h4" gutterBottom>
        Pending Exams
      </Typography>
      <Typography variant="body1" sx={{ mb: 3 }}>
        Review and approve exams created by instructors.
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      {loading && !error && (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {!loading && pendingExams.length === 0 && (
        <Alert severity="info">No pending exams to approve at this time.</Alert>
      )}

      {!loading && pendingExams.length > 0 && (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>Exam Title</strong></TableCell>
                <TableCell><strong>Description</strong></TableCell>
                <TableCell><strong>Duration</strong></TableCell>
                <TableCell><strong>Created By</strong></TableCell>
                <TableCell><strong>Created At</strong></TableCell>
                <TableCell><strong>Actions</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {pendingExams.map((exam) => (
                <TableRow key={exam._id}>
                  <TableCell>{exam.title}</TableCell>
                  <TableCell>{exam.description || 'No description'}</TableCell>
                  <TableCell>{exam.duration} minutes</TableCell>
                  <TableCell>
                    {exam.createdBy ? exam.createdBy.username : 'Unknown'}
                  </TableCell>
                  <TableCell>{formatDate(exam.createdAt)}</TableCell>
                  <TableCell>
                    <Button
                      variant="contained"
                      color="success"
                      startIcon={<Check />}
                      onClick={() => handleApproveExam(exam._id)}
                      disabled={loading}
                      sx={{ mr: 1 }}
                    >
                      Approve
                    </Button>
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

export default PendingExams;

import React, { useEffect, useState } from 'react';
import { apiRequest } from '../config/api';
import { EndPOINTS } from '../config/endpoints';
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
  CircularProgress,
  Alert,
  Box,
  Chip
} from '@mui/material';
import { format } from 'date-fns';

const ExamHistory = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchExamHistory = async () => {
      const sessionId = localStorage.getItem('sessionId');
      try {
        setLoading(true);
        const response = await apiRequest(
          EndPOINTS.examHistory,
          null,
          { headers: { Authorization: sessionId } }
        );
        
        console.log("Exam history response:", response);
        
        if (Array.isArray(response)) {
          setHistory(response);
        } else if (response && Array.isArray(response.history)) {
          // If the API returns data in a nested structure
          setHistory(response.history);
        } else {
          // If we got a response but it's not in expected format
          console.error("Unexpected response format:", response);
          setError("The exam history data format is unexpected. Please try again later.");
          setHistory([]);
        }
      } catch (error) {
        console.error('Error fetching exam history:', error);
        setError("Failed to load exam history. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchExamHistory();
  }, []);

  const formatDate = (dateString) => {
    try {
      return format(new Date(dateString), 'MMM d, yyyy h:mm a');
    } catch (error) {
      return dateString || 'N/A';
    }
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress size={60} />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Exam History
      </Typography>
      
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}
      
      {history.length === 0 ? (
        <Alert severity="info">
          No exam history found.
        </Alert>
      ) : (
        <TableContainer component={Paper} elevation={2}>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: 'primary.main' }}>
                <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Username</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Exam Name</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Score</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Result</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Date</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {history.map((record, idx) => (
                <TableRow key={idx} hover>
                  <TableCell>{record.username || record.user?.username || 'N/A'}</TableCell>
                  <TableCell>{record.examTitle || record.exam?.title || 'N/A'}</TableCell>
                  <TableCell>
                    {record.score !== undefined ? (
                      <Box>
                        <Typography variant="body2" fontWeight="medium">
                          {record.score} / {record.totalQuestions || record.total || '?'}
                        </Typography>
                        {record.percentage && (
                          <Typography variant="caption" color="text.secondary">
                            ({record.percentage}%)
                          </Typography>
                        )}
                      </Box>
                    ) : 'N/A'}
                  </TableCell>
                  <TableCell>
                    {record.result && (
                      <Chip 
                        label={record.result === 'pass' ? 'PASSED' : 'FAILED'} 
                        color={record.result === 'pass' ? 'success' : 'error'}
                        size="small"
                      />
                    )}
                  </TableCell>
                  <TableCell>{formatDate(record.date || record.createdAt || record.completedAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Container>
  );
};

export default ExamHistory;

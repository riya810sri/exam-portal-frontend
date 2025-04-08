import React, { useEffect, useState } from 'react';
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
  Box
} from '@mui/material';

const CompletedExams = () => {
  const [completedExams, setCompletedExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCompletedExams = async () => {
      try {
        const response = await fetch(`http://localhost:8000/api/exam-attendance/completed`);

        if (!response.ok) {
          throw new Error("Failed to fetch completed exams.");
        }

        const data = await response.json();
        setCompletedExams(data);
      } catch (err) {
        console.error("Error:", err);
        setError("Failed to load completed exams.");
      } finally {
        setLoading(false);
      }
    };

    fetchCompletedExams();
  }, []);

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Completed Exams
      </Typography>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : completedExams.length === 0 ? (
        <Alert severity="info">You haven’t completed any exams yet.</Alert>
      ) : (
        <Paper elevation={3}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell><strong>Exam Title</strong></TableCell>
                  <TableCell align="right"><strong>Score (%)</strong></TableCell>
                  <TableCell align="right"><strong>Date</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {completedExams.map((exam, index) => (
                  <TableRow key={index}>
                    <TableCell>{exam.title || "Untitled Exam"}</TableCell>
                    <TableCell align="right">{exam.score ?? "N/A"}</TableCell>
                    <TableCell align="right">
                      {exam.date ? new Date(exam.date).toLocaleDateString() : "Not Available"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </Container>
  );
};

export default CompletedExams;

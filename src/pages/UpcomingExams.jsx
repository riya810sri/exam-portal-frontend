import React, { useEffect, useState } from 'react';
import {
  Container,
  Typography,
  Paper,
  List,
  ListItem,
  ListItemText,
  Divider,
  Box,
  CircularProgress,
  Alert,
} from '@mui/material';

const UpcomingExams = () => {
  const [upcomingExams, setUpcomingExams] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const fetchUpcomingExams = async () => {
      try {
        // 🔁 Replace this URL with your actual backend endpoint
        const response = await fetch("http://localhost:8000/api/upcoming-exams");
        const data = await response.json();

        if (!response.ok) throw new Error(data.message || "Failed to fetch exams");

        setUpcomingExams(data);
      } catch (err) {
        console.error("Error fetching upcoming exams:", err);
        setError("Failed to load upcoming UPI exams. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchUpcomingExams();
  }, []);

  return (
    <Container maxWidth="md" sx={{ mt: 4 }}>
      <Typography variant="h4" gutterBottom>
        Upcoming Exams
      </Typography>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <CircularProgress />
        </Box>
      ) : upcomingExams.length === 0 ? (
        <Alert severity="info">No upcoming exams scheduled.</Alert>
      ) : (
        <Paper elevation={3}>
          <List>
            {upcomingExams.map((exam, index) => (
              <Box key={index}>
                <ListItem alignItems="flex-start">
                  <ListItemText
                    primary={
                      <Typography variant="h6">{exam.title}</Typography>
                    }
                    secondary={
                      <>
                        <Typography variant="body2" color="text.secondary">
                          Date: {new Date(exam.date).toLocaleDateString()}
                        </Typography>
                        <Typography variant="body2">
                          {exam.description}
                        </Typography>
                      </>
                    }
                  />
                </ListItem>
                {index < upcomingExams.length - 1 && <Divider />}
              </Box>
            ))}
          </List>
        </Paper>
      )}
    </Container>
  );
};

export default UpcomingExams;

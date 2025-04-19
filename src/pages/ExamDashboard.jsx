import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import {apiRequest} from '../config/api'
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
  CircularProgress
} from '@mui/material';
import {
  ViewList,
  BarChart,
  School,
  CalendarMonth,
  QuestionAnswer
} from '@mui/icons-material';
import { EndPOINTS } from '../config/endpoints';

const ExamDashboard = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [exams, setExams] = useState([]);
  const [stats, setStats] = useState({
    availableExams: 0,
    completedExams: 0,
    averageScore: 0,
    upcomingExams: 0
  });
 
  const user = JSON.parse(localStorage.getItem('user'));
const navigate = useNavigate()
const sessionId = localStorage.getItem('sessionId')
const token = localStorage.getItem('token')
console.log(sessionId);

const handleDetailsClick = (label) => {
  switch (label) {
    case "Available Exams":
      navigate("/available-exams");
      break;
    case "Completed Exams":
      navigate("/completed-exams");
      break;
    case "Average Score":
      navigate("/score-summary");
      break;
    case "Upcoming Exams":
      navigate("/upcoming-exams");
      break;
    default:
      break;
  }
};

  useEffect(() => {
    const fetchExams = async () => {
      setLoading(true);
     
      try {
        const endpointWithQuery = {
          ...EndPOINTS.examFetch,
          url: `${EndPOINTS.examFetch.url}`,
        };
        
        const response = await apiRequest(endpointWithQuery, null, {
          Authorization: sessionId,
        });
        
        
        console.log("Response from ED1" , response);
        
        
        
        // const data = await response

        // if (!response.ok) throw new Error(data.message || "Failed to fetch exams");
        if (!Array.isArray(response)) {
          throw new Error(response?.message || "Unexpected response format");
        }
        const results = JSON.parse(localStorage.getItem("examResults")) || [];
        const completedExams = results.length;
        const totalScore = results.reduce((sum, exam) => sum + (exam.score || 0), 0);
        const averageScore = completedExams > 0 ? Math.round(totalScore / completedExams) : 0;

        const upcomingExams = response.filter(exam => new Date(exam.date) > new Date()).length;
        const availableExams = response.length;

        setStats({
          availableExams,
          completedExams,
          averageScore,
          upcomingExams
        });

        setExams(response);
      } catch (err) {
        console.error("Error fetching exams:", err);
        setError("Failed to load dashboard stats. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchExams();
  }, []);

  const handleDeleteExam = async (examId) => {
    try {
      const data = await apiRequest(EndPOINTS.deleteExam(examId), {
        headers: {
          Authorization:sessionId
        }
      });

      // No need to call res.json() as apiRequest likely already handles this
      // Update the exams state to remove the deleted exam
      const updatedExams = exams.filter((exam) => exam._id !== examId);
      setExams(updatedExams);
      alert("Exam deleted successfully");
    } catch (err) {
      console.error("Error deleting exam:", err);
      alert("Failed to delete exam");
    }
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography variant="h4">Exam Dashboard</Typography>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}
      {loading && <Box sx={{ display: 'flex', justifyContent: 'center', my: 3 }}><CircularProgress /></Box>}

      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Paper sx={{ p: 3, background: 'linear-gradient(120deg, #2c3e50 0%, #1a2639 100%)', color: 'white' }}>
            <Typography variant="h5">Welcome to the Exam Center</Typography>
            <Typography variant="body1" sx={{ mb: 3 }}>
              Access all your exams, monitor your progress, and challenge yourself with new assessments.
            </Typography>
            <Button variant="contained" color="primary" component={Link} to="/available-exams" startIcon={<ViewList />}>
              Browse Exams
            </Button>
          </Paper>
        </Grid>

        {/* Stats */}
        {[
          { label: "Available Exams", value: stats.availableExams, icon: <ViewList />, color: '#4caf50' },
          { label: "Completed Exams", value: stats.completedExams, icon: <BarChart />, color: '#f44336' },
          { label: "Average Score", value: `${stats.averageScore}%`, icon: <School />, color: '#ff9800' },
          { label: "Upcoming Exams", value: stats.upcomingExams, icon: <CalendarMonth />, color: '#2196f3' },
        ].map((stat, idx) => (
          <Grid key={idx} item xs={12} sm={6} md={3}>
            <Paper sx={cardStyle(stat.color)}>
              {React.isValidElement(stat.icon) &&
                React.cloneElement(stat.icon, {
                  sx: {
                    fontSize: 40,
                    color: stat.color || 'primary',
                    mb: 1
                  }
                })}
              <Typography variant="h6">{stat.label}</Typography>
              {loading ? (
                <Skeleton width="60%" height={40} />
              ) : (
                <Typography variant="h4" sx={{ fontWeight: 'bold', my: 1 }}>{stat.value}</Typography>
              )}
              <Button variant="text" size="small" onClick={()=>handleDetailsClick(stat.label)}>Details</Button>
            </Paper>
          </Grid>
        ))}

        {/* Admin-only Exam List */}
        {user?.role === 'admin' && (
          <Grid item xs={12}>
            <Typography variant="h6" sx={{ mt: 3 }}>Your Created Exams</Typography>
            <Divider sx={{ mb: 2 }} />
            <Grid container spacing={2}>
              {exams.length === 0 && (
                <Grid item xs={12}>
                  <Alert severity="info">No exams created yet.</Alert>
                </Grid>
              )}

              {exams.map((exam) => (
                <Grid item xs={12} md={6} key={exam._id}>
                  <Paper sx={{ p: 2 }}>
                    <Typography variant="h6">{exam.title}</Typography>
                    <Typography variant="body2" sx={{ mb: 1 }}>Created By: {exam.createdBy}</Typography>

                    {user._id === exam.createdBy && (
                      <Box sx={{ display: 'flex', gap: 2 }}>
                        <Button
                          variant="contained"
                          color="error"
                          onClick={() => handleDeleteExam(exam._id)}
                        >
                          Delete
                        </Button>
                        <Button
                          variant="contained"
                          component={Link}
                          to={`/admin/exams/${exam._id}/add-question`}
                        >
                          Add Question
                        </Button>
                      </Box>
                    )}
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Grid>
        )}

        {/* Support Section */}
        <Grid item xs={12}>
          <Paper sx={{ p: 3, mt: 2 }}>
            <Typography variant="h6">Need Help or Support?</Typography>
            <Divider sx={{ mb: 2 }} />
            <Grid container spacing={2}>
              <Grid item xs={12} md={8}>
                <Typography paragraph>If you're having trouble with any aspect of your exams, our support team is ready to assist you.</Typography>
                <Box sx={{ display: 'flex', gap: 2 }}>
                  <Button variant="outlined" startIcon={<QuestionAnswer />} component={Link} to="/support">Contact Support</Button>
                  <Button variant="outlined" component={Link} to="/my-courses">My Courses</Button>
                </Box>
              </Grid>
              <Grid item xs={12} md={4}>
                <Alert severity="info"><strong>Exam Tips:</strong> Ensure a stable internet connection before starting an exam. The timer cannot be paused once started.</Alert>
              </Grid>
            </Grid>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
};

// Styling
const cardStyle = (borderColor) => ({
  p: 2,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  textAlign: 'center',
  height: '100%',
  borderTop: `4px solid ${borderColor}`
});

export default ExamDashboard;

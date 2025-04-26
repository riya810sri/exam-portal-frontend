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
  CircularProgress,
  Chip
} from '@mui/material';
import {
  ViewList,
  BarChart,
  School,
  CalendarMonth,
  QuestionAnswer,
  Check,
  HourglassEmpty,
  UpdateOutlined,
  EmojiEvents,
  AccessTime
} from '@mui/icons-material';
import { EndPOINTS } from '../config/endpoints';

const ExamDashboard = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [exams, setExams] = useState([]);
  const [myExams, setMyExams] = useState([]);
  const [examSummary, setExamSummary] = useState({
    totalExams: 0,
    totalAttempts: 0,
    completedAttempts: 0,
    passedExams: 0
  });
  const [stats, setStats] = useState({
    availableExams: 0,
    completedExams: 0,
    averageScore: 0,
    upcomingExams: 0,
    pendingExams: 0
  });
 
  const user = JSON.parse(localStorage.getItem('user'));
  const navigate = useNavigate();
  const sessionId = localStorage.getItem('sessionId');

  const handleDetailsClick = (label) => {
    switch (label) {
      case "Available Exams":
        navigate("/available-exams");
        break;
      case "Completed Exams":
        navigate("/exam-history");
        break;
      case "Pending Exams":
        navigate("/pending-exams");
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
    const fetchData = async () => {
      setLoading(true);
      setError(null); // Reset error state at the start
      
      try {
        // For all users, fetch my-exams data with proper authorization
        const myExamsResponse = await apiRequest(
          EndPOINTS.myExams,
          null,
          {
            headers: {
              Authorization: sessionId
            }
          }
        );
        console.log("My exams response:", myExamsResponse);
        
        // Handle response for normal users
        if (myExamsResponse && myExamsResponse.summary) {
          // Set exam summary data directly from the API response
          setExamSummary({
            totalExams: myExamsResponse.summary.totalExams || 0,
            totalAttempts: myExamsResponse.summary.totalAttempts || 0,
            completedAttempts: myExamsResponse.summary.completedAttempts || 0,
            passedExams: myExamsResponse.summary.passedExams || 0
          });
          
          setMyExams(myExamsResponse.exams || []);
          
          // For normal users, immediately update stats using summary data
          if (user?.role !== 'admin') {
            setStats(prevStats => ({
              ...prevStats,
              availableExams: myExamsResponse.summary.totalExams || 0,
              completedExams: myExamsResponse.summary.completedAttempts || 0,
              averageScore: calculateAveragePercentage(myExamsResponse.exams || [])
            }));
          }
        } else if (myExamsResponse && Array.isArray(myExamsResponse.exams)) {
          // Handle case where response exists but doesn't have expected structure
          console.log("Response does not contain summary but has exams array:", myExamsResponse);
          
          // Create a default summary based on the exams array
          const exams = myExamsResponse.exams;
          const summary = {
            totalExams: exams.length,
            totalAttempts: exams.reduce((sum, exam) => sum + (Array.isArray(exam.attempts) ? exam.attempts.length : 0), 0),
            completedAttempts: exams.reduce((sum, exam) => sum + (Array.isArray(exam.attempts) ? exam.attempts.filter(a => a.status === 'COMPLETED').length : 0), 0),
            passedExams: exams.reduce((sum, exam) => sum + (Array.isArray(exam.attempts) ? (exam.attempts.some(a => a.passed === true) ? 1 : 0) : 0), 0)
          };
          
          setExamSummary(summary);
          setMyExams(exams);
          
          if (user?.role !== 'admin') {
            setStats(prevStats => ({
              ...prevStats,
              availableExams: summary.totalExams,
              completedExams: summary.completedAttempts,
              averageScore: calculateAveragePercentage(exams)
            }));
          }
        } else {
          console.warn("Received unexpected response format from API:", myExamsResponse);
          // Set default values
          setExamSummary({
            totalExams: 0,
            totalAttempts: 0,
            completedAttempts: 0,
            passedExams: 0
          });
          setMyExams([]);
        }
        
        // For admins, continue fetching admin stats
        if (user?.role === 'admin') {
          // Fetch all exams
          const response = await apiRequest(
            EndPOINTS.examFetch,
            null,
            {
              headers: {
                Authorization: sessionId
              }
            }
          );
          console.log("All exams response:", response);
          
          if (!Array.isArray(response)) {
            throw new Error(response?.message || "Unexpected response format");
          }

          // Fetch pending exams
          const pendingResponse = await apiRequest(
            EndPOINTS.pendingExams,
            null,
            {
              headers: {
                Authorization: sessionId
              }
            }
          );
          console.log("Pending exams response:", pendingResponse);
          
          const pendingExams = Array.isArray(pendingResponse) ? pendingResponse.length : 
                            (pendingResponse && Array.isArray(pendingResponse.exams) ? pendingResponse.exams.length : 0);

          // Fetch exam history/completed exams
          const historyResponse = await apiRequest(
            EndPOINTS.examHistory,
            null,
            {
              headers: {
                Authorization: sessionId
              }
            }
          );
          console.log("Exam history response:", historyResponse);
          
          // Calculate stats
          const completedExams = Array.isArray(historyResponse) ? historyResponse.length : 
                                (historyResponse && Array.isArray(historyResponse.history) ? historyResponse.history.length : 0);
          
          // Calculate average score from completed exams
          let totalScore = 0;
          let scoreCount = 0;
          
          if (Array.isArray(historyResponse)) {
            historyResponse.forEach(exam => {
              if (exam.score !== undefined) {
                totalScore += Number(exam.score);
                scoreCount++;
              }
            });
          } else if (historyResponse && Array.isArray(historyResponse.history)) {
            historyResponse.history.forEach(exam => {
              if (exam.score !== undefined) {
                totalScore += Number(exam.score);
                scoreCount++;
              }
            });
          }
          
          const averageScore = scoreCount > 0 ? Math.round(totalScore / scoreCount) : 0;

          // Filter for upcoming exams (published but not taken exams)
          const publishedExams = response.filter(exam => exam.status === 'PUBLISHED');
          const takenExamIds = [];
          
          if (Array.isArray(historyResponse)) {
            historyResponse.forEach(exam => {
              if (exam.examId) takenExamIds.push(exam.examId);
            });
          } else if (historyResponse && Array.isArray(historyResponse.history)) {
            historyResponse.history.forEach(exam => {
              if (exam.examId) takenExamIds.push(exam.examId);
            });
          }
          
          const upcomingExams = publishedExams.filter(exam => !takenExamIds.includes(exam._id)).length;
          const availableExams = publishedExams.length;

          setStats({
            availableExams,
            completedExams,
            averageScore,
            upcomingExams,
            pendingExams
          });

          setExams(response);
        }
      } catch (err) {
        console.error("Error fetching exams:", err);
        // More specific error message
        const errorMessage = err.response?.data?.message || 
          "Failed to load dashboard stats. Please try again later.";
        setError(errorMessage);
        
        // Set default values to prevent UI from breaking
        setExamSummary({
          totalExams: 0,
          totalAttempts: 0,
          completedAttempts: 0,
          passedExams: 0
        });
      } finally {
        setLoading(false);
      }
    };

    // Only fetch data if there's a sessionId available
    if (sessionId) {
      fetchData();
    } else {
      setError("No authentication token found. Please login again.");
    }
  }, [sessionId, user?.role]);

  const handleDeleteExam = async (examId) => {
    try {
      const data = await apiRequest(EndPOINTS.deleteExam(examId), {
        headers: {
          Authorization: sessionId
        }
      });

      // Update the exams state to remove the deleted exam
      const updatedExams = exams.filter((exam) => exam._id !== examId);
      setExams(updatedExams);
      alert("Exam deleted successfully");
    } catch (err) {
      console.error("Error deleting exam:", err);
      alert("Failed to delete exam");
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
      
      console.log("Exam approval response:", response);
      
      // Update the exam status in the exams state
      const updatedExams = exams.map(exam => 
        exam._id === examId ? { ...exam, status: 'APPROVED' } : exam
      );
      
      setExams(updatedExams);
      alert("Exam approved successfully");
    } catch (err) {
      console.error("Error approving exam:", err);
      alert("Failed to approve exam");
    } finally {
      setLoading(false);
    }
  };

  // Calculate the average percentage for completed exams for normal users
  const calculateAveragePercentage = (exams) => {
    if (!exams || !Array.isArray(exams) || exams.length === 0) return 0;
    
    let totalPercentage = 0;
    let count = 0;
    
    try {
      exams.forEach(exam => {
        if (exam && Array.isArray(exam.attempts)) {
          exam.attempts.forEach(attempt => {
            if (attempt && attempt.status === 'COMPLETED' && attempt.percentage) {
              // Handle percentage as string or number
              const percentage = typeof attempt.percentage === 'string' 
                ? parseFloat(attempt.percentage.replace('%', '')) 
                : parseFloat(attempt.percentage);
              
              if (!isNaN(percentage)) {
                totalPercentage += percentage;
                count++;
              }
            }
          });
        }
      });
      
      return count > 0 ? Math.round(totalPercentage / count) : 0;
    } catch (error) {
      console.error("Error calculating average percentage:", error);
      return 0; // Return safe default on error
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
        <Grid container item spacing={3} sx={{ mt: 1 }}>
          {user?.role !== 'admin' ? (
            // Normal user stats based on my-exams endpoint
            <>
              <Grid item xs={12} sm={6} md={3}>
                <Paper sx={cardStyle('#4caf50')}>
                  <ViewList sx={{ fontSize: 40, color: '#4caf50', mb: 1 }} />
                  <Typography variant="h6">Total Exams</Typography>
                  {loading ? (
                    <Skeleton width="60%" height={40} />
                  ) : (
                    <Typography variant="h4" sx={{ fontWeight: 'bold', my: 1 }}>
                      {examSummary.totalExams}
                    </Typography>
                  )}
                  <Button variant="text" size="small" onClick={() => handleDetailsClick("Available Exams")}>View All</Button>
                </Paper>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Paper sx={cardStyle('#f44336')}>
                  <AccessTime sx={{ fontSize: 40, color: '#f44336', mb: 1 }} />
                  <Typography variant="h6">Total Attempts</Typography>
                  {loading ? (
                    <Skeleton width="60%" height={40} />
                  ) : (
                    <Typography variant="h4" sx={{ fontWeight: 'bold', my: 1 }}>
                      {examSummary.totalAttempts}
                    </Typography>
                  )}
                  <Button variant="text" size="small" onClick={() => handleDetailsClick("Completed Exams")}>View History</Button>
                </Paper>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Paper sx={cardStyle('#2196f3')}>
                  <School sx={{ fontSize: 40, color: '#2196f3', mb: 1 }} />
                  <Typography variant="h6">Completed Attempts</Typography>
                  {loading ? (
                    <Skeleton width="60%" height={40} />
                  ) : (
                    <Typography variant="h4" sx={{ fontWeight: 'bold', my: 1 }}>
                      {examSummary.completedAttempts}
                    </Typography>
                  )}
                  <Button variant="text" size="small" onClick={() => handleDetailsClick("Completed Exams")}>Details</Button>
                </Paper>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Paper sx={cardStyle('#ff9800')}>
                  <EmojiEvents sx={{ fontSize: 40, color: '#ff9800', mb: 1 }} />
                  <Typography variant="h6">Passed Exams</Typography>
                  {loading ? (
                    <Skeleton width="60%" height={40} />
                  ) : (
                    <Typography variant="h4" sx={{ fontWeight: 'bold', my: 1 }}>
                      {examSummary.passedExams}
                    </Typography>
                  )}
                  <Button variant="text" size="small" component={Link} to="/exam-history">View All</Button>
                </Paper>
              </Grid>
            </>
          ) : (
            // Admin stats (existing implementation)
            <>
              <Grid item xs={12} sm={6} md={4} lg>
                <Paper sx={cardStyle('#4caf50')}>
                  <ViewList sx={{ fontSize: 40, color: '#4caf50', mb: 1 }} />
                  <Typography variant="h6">Available Exams</Typography>
                  {loading ? (
                    <Skeleton width="60%" height={40} />
                  ) : (
                    <Typography variant="h4" sx={{ fontWeight: 'bold', my: 1 }}>{stats.availableExams}</Typography>
                  )}
                  <Button variant="text" size="small" onClick={() => handleDetailsClick("Available Exams")}>View All</Button>
                </Paper>
              </Grid>

              <Grid item xs={12} sm={6} md={4} lg>
                <Paper sx={cardStyle('#f44336')}>
                  <BarChart sx={{ fontSize: 40, color: '#f44336', mb: 1 }} />
                  <Typography variant="h6">Completed Exams</Typography>
                  {loading ? (
                    <Skeleton width="60%" height={40} />
                  ) : (
                    <Typography variant="h4" sx={{ fontWeight: 'bold', my: 1 }}>{stats.completedExams}</Typography>
                  )}
                  <Button variant="text" size="small" onClick={() => handleDetailsClick("Completed Exams")}>View History</Button>
                </Paper>
              </Grid>

              <Grid item xs={12} sm={6} md={4} lg>
                <Paper sx={cardStyle('#ff9800')}>
                  <School sx={{ fontSize: 40, color: '#ff9800', mb: 1 }} />
                  <Typography variant="h6">Average Score</Typography>
                  {loading ? (
                    <Skeleton width="60%" height={40} />
                  ) : (
                    <Typography variant="h4" sx={{ fontWeight: 'bold', my: 1 }}>{stats.averageScore}%</Typography>
                  )}
                  <Button variant="text" size="small" onClick={() => handleDetailsClick("Average Score")}>Details</Button>
                </Paper>
              </Grid>

              <Grid item xs={12} sm={6} md={4} lg>
                <Paper sx={cardStyle('#2196f3')}>
                  <UpdateOutlined sx={{ fontSize: 40, color: '#2196f3', mb: 1 }} />
                  <Typography variant="h6">Upcoming Exams</Typography>
                  {loading ? (
                    <Skeleton width="60%" height={40} />
                  ) : (
                    <Typography variant="h4" sx={{ fontWeight: 'bold', my: 1 }}>{stats.upcomingExams}</Typography>
                  )}
                  <Button variant="text" size="small" onClick={() => handleDetailsClick("Upcoming Exams")}>View All</Button>
                </Paper>
              </Grid>

              {user?.role === 'admin' && (
                <Grid item xs={12} sm={6} md={4} lg>
                  <Paper sx={cardStyle('#9c27b0')}>
                    <HourglassEmpty sx={{ fontSize: 40, color: '#9c27b0', mb: 1 }} />
                    <Typography variant="h6">Pending Exams</Typography>
                    {loading ? (
                      <Skeleton width="60%" height={40} />
                    ) : (
                      <Typography variant="h4" sx={{ fontWeight: 'bold', my: 1 }}>{stats.pendingExams}</Typography>
                    )}
                    <Button variant="text" size="small" onClick={() => handleDetailsClick("Pending Exams")}>View All</Button>
                  </Paper>
                </Grid>
              )}
            </>
          )}
        </Grid>

        {/* Recent Exams for normal users */}
        {user?.role !== 'admin' && myExams.length > 0 && (
          <Grid item xs={12}>
            <Typography variant="h6" sx={{ mt: 3 }}>Your Recent Exams</Typography>
            <Divider sx={{ mb: 2 }} />
            <Grid container spacing={2}>
              {myExams.slice(0, 4).map((exam) => (
                <Grid item xs={12} md={6} key={exam.examId}>
                  <Paper sx={{ p: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                      <Typography variant="h6">{exam.examTitle}</Typography>
                      {exam.attempts.length > 0 && (
                        <Chip 
                          label={exam.attempts[0].status === 'COMPLETED' 
                            ? exam.attempts[0].passed ? 'PASSED' : 'FAILED'
                            : exam.attempts[0].status}
                          color={exam.attempts[0].status === 'COMPLETED' 
                            ? exam.attempts[0].passed ? 'success' : 'error'
                            : 'warning'}
                          size="small"
                        />
                      )}
                    </Box>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      {exam.examDescription || 'No description available'}
                    </Typography>
                    {exam.attempts.length > 0 && (
                      <Typography variant="body2" sx={{ mb: 2 }}>
                        Last Attempt: {exam.attempts[0].status === 'COMPLETED' 
                          ? `Score: ${exam.attempts[0].score}/${exam.attempts[0].totalQuestions} (${exam.attempts[0].percentage}%)`
                          : 'In Progress'}
                      </Typography>
                    )}
                    <Box sx={{ display: 'flex', gap: 2 }}>
                      <Button
                        variant="contained"
                        color="primary"
                        component={Link}
                        to={`/exam-details/${exam.examId}`}
                        size="small"
                      >
                        View Details
                      </Button>
                      <Button
                        variant="outlined"
                        component={Link}
                        to={`/attend-exam/${exam.examId}`}
                        size="small"
                      >
                        Take Exam
                      </Button>
                    </Box>
                  </Paper>
                </Grid>
              ))}
            </Grid>
            {myExams.length > 4 && (
              <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
                <Button 
                  variant="outlined" 
                  component={Link} 
                  to="/my-exam"
                >
                  View All Exams
                </Button>
              </Box>
            )}
          </Grid>
        )}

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
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                      <Typography variant="h6">{exam.title}</Typography>
                      <Chip 
                        label={exam.status || 'PENDING'} 
                        color={exam.status === 'APPROVED' ? 'success' : exam.status === 'PUBLISHED' ? 'primary' : 'warning'}
                        size="small"
                      />
                    </Box>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      Created By: {exam.createdBy?.username || (typeof exam.createdBy === 'object' ? 'Unknown' : exam.createdBy)}
                    </Typography>

                    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                      {user._id === (exam.createdBy?._id || exam.createdBy) && (
                        <>
                          <Button
                            variant="contained"
                            color="error"
                            onClick={() => handleDeleteExam(exam._id)}
                            size="small"
                          >
                            Delete
                          </Button>
                          <Button
                            variant="contained"
                            component={Link}
                            to={`/exam/${exam._id}`}
                            size="small"
                          >
                            Add Question
                          </Button>
                        </>
                      )}
                      
                      {/* Add Approve button for admins when exam status is PENDING */}
                      {user?.role === 'admin' && (exam.status === 'PENDING' || !exam.status) && (
                        <Button
                          variant="contained"
                          color="success"
                          startIcon={<Check />}
                          onClick={() => handleApproveExam(exam._id)}
                          disabled={loading}
                          size="small"
                        >
                          Approve
                        </Button>
                      )}
                      
                      {/* View button for all exams */}
                      <Button
                        variant="outlined"
                        component={Link}
                        to={`/exam/${exam._id}`}
                        size="small"
                      >
                        View Details
                      </Button>
                    </Box>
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
                  <Button variant="outlined" component={Link} to="/my-exam">My Exams</Button>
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

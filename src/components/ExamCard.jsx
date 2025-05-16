import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Button,
  Chip,
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  CircularProgress,
  Badge,
  List,
  ListItem,
  ListItemText,
  Divider,
  ButtonGroup
} from '@mui/material';
import {
  AccessTime,
  Help,
  CheckCircle,
  Refresh,
  History,
  Verified,
  Block,
  Delete,
  Edit,
  Settings,
  AddCircleOutline
} from '@mui/icons-material';
import { apiRequest } from '../config/api';
import { EndPOINTS } from '../config/endpoints';

const ExamCard = ({ exam, showDeleteButton, handleDelete }) => {
  const navigate = useNavigate();
  const [openDialog, setOpenDialog] = useState(false);
  const [attemptCount, setAttemptCount] = useState(0);
  const [attemptHistory, setAttemptHistory] = useState([]);
  const [loadingAttempts, setLoadingAttempts] = useState(false);
  const [isSecondAttempt, setIsSecondAttempt] = useState(false);
  const [maxAttemptsReached, setMaxAttemptsReached] = useState(false);
  const [openAttemptsDialog, setOpenAttemptsDialog] = useState(false);
  const [examPassed, setExamPassed] = useState(false);
  const [bestScore, setBestScore] = useState(null);
  const [bestPercentage, setBestPercentage] = useState(null);

  const user = JSON.parse(localStorage.getItem("user") || '{}');
  // Check both role='admin' and isAdmin=true for backward compatibility
  const isAdmin = user?.role === 'admin' || user?.isAdmin === true;
  const sessionId = localStorage.getItem("sessionId");

  const totalQuestions = useMemo(() => {
    console.log('ExamCard - Calculating totalQuestions for exam:', exam.title || 'Unknown');
    
    // Method 1: Direct totalQuestions property
    if (typeof exam.totalQuestions === 'number') {
      console.log('ExamCard - Using direct totalQuestions property:', exam.totalQuestions);
      return exam.totalQuestions;
    }
    
    // Method 2: Check for questionCount property (found in API response)
    if (typeof exam.questionCount === 'number') {
      console.log('ExamCard - Using questionCount property:', exam.questionCount);
      return exam.questionCount;
    }
    
    // Method 3: Sections with mcqs/shortAnswers arrays
    const mcqsCount = exam.sections?.mcqs?.length || 0;
    const shortAnswersCount = exam.sections?.shortAnswers?.length || 0;
    if (mcqsCount > 0 || shortAnswersCount > 0) {
      console.log('ExamCard - Using sections count - MCQs:', mcqsCount, 'Short Answers:', shortAnswersCount);
      return mcqsCount + shortAnswersCount;
    }
    
    // Method 4: Questions array
    if (Array.isArray(exam.questions)) {
      console.log('ExamCard - Using questions array length:', exam.questions.length);
      return exam.questions.length;
    }
    
    // Method 5: Try to count from attempts data
    if (exam.attempts && exam.attempts[0] && exam.attempts[0].totalQuestions) {
      console.log('ExamCard - Using attempts totalQuestions:', exam.attempts[0].totalQuestions);
      return exam.attempts[0].totalQuestions;
    }
    
    console.log('ExamCard - Could not determine question count, defaulting to 0');
    // Default fallback
    return 0;
  }, [exam]);

  useEffect(() => {
    const fetchAttemptCount = async () => {
      if (!exam._id) return;

      setLoadingAttempts(true);
      try {
        const response = await apiRequest(EndPOINTS.examAttempts(exam._id), null, {
          headers: {
            Authorization: sessionId
          }
        });

        if (response) {
          if (response.message && response.message.includes("Maximum attempts reached")) {
            setMaxAttemptsReached(true);
            setAttemptCount(response.currentAttempts || 2);
            setAttemptHistory(response.attempts || []);
          } else if (response.attempts) {
            setAttemptCount(response.attempts);
          } else {
            setAttemptCount(0);
          }

          if (response.userStatus) {
            setExamPassed(response.userStatus.hasPassed || false);
            setBestScore(response.userStatus.bestScore);
            setBestPercentage(response.userStatus.bestPercentage);
          }

          if (response.attempts && Array.isArray(response.attempts)) {
            const passed = response.attempts.some(attempt => attempt.status === "passed");
            if (passed) {
              setExamPassed(true);
            }
          }
        } else {
          setAttemptCount(0);
        }
      } catch (error) {
        console.error('Error fetching attempt count:', error);
        setAttemptCount(0);
      } finally {
        setLoadingAttempts(false);
      }
    };

    fetchAttemptCount();
  }, [exam._id, sessionId]);

  // Add more explicit debugging for admin status
  useEffect(() => {
    // Retrieve user data directly on each render to ensure it's current
    const userData = localStorage.getItem('user');
    const parsedUser = userData ? JSON.parse(userData) : null;
    const currentRole = parsedUser?.role;
    
    console.log("ExamCard Admin Status Debug:", { 
      userFromProps: user,
      userFromStorage: parsedUser,
      propsRole: user?.role, 
      storageRole: currentRole,
      isAdminFromProps: user?.role === 'admin',
      isAdminDirectCheck: currentRole === 'admin',
      showDeleteButton,
      examId: exam._id
    });
    
    // If there's a mismatch between user in localStorage and component state
    if (currentRole === 'admin' && user?.role !== 'admin') {
      console.warn("Admin role mismatch detected. Refreshing page to update user data...");
      // Optional: window.location.reload();
    }
  }, [showDeleteButton, isAdmin, user, exam._id]);

  const handleStartExam = async () => {
    if (examPassed) {
      setOpenDialog(true);
      return;
    }

    try {
      setLoadingAttempts(true);
      console.log("Starting exam with ID:", exam._id);
      
      // Use examAttend endpoint instead of checkExamEligibility
      const response = await apiRequest(EndPOINTS.examAttend(exam._id), null, {
        headers: {
          Authorization: sessionId
        }
      });
      
      console.log("Exam start response:", response);

      // Check if response indicates exam is already passed
      if (response && response.userStatus && response.userStatus.hasPassed) {
        setExamPassed(true);
      }

      setOpenDialog(true);
      setIsSecondAttempt(attemptCount === 1);
    } catch (error) {
      if (error.message && error.message.includes('403')) {
        setExamPassed(true);
        setOpenDialog(true);
      } else {
        console.error('Error starting exam:', error);
        alert(`Error: ${error.message || 'Failed to start exam'}`);
      }
    } finally {
      setLoadingAttempts(false);
    }
  };

  const handleConfirm = () => {
    setOpenDialog(false);

    if (examPassed) {
      return;
    }

    if (isSecondAttempt) {
      navigate(`/attend-exam/${exam._id}?newAttempt=true`);
    } else {
      navigate(`/attend-exam/${exam._id}`);
    }
  };

  const handleClose = () => {
    setOpenDialog(false);
  };

  const handleViewAttemptHistory = () => {
    setOpenAttemptsDialog(true);
  };

  const handleAttemptsDialogClose = () => {
    setOpenAttemptsDialog(false);
  };

  const deleteExam = async () => {
    try {
      console.log("Deleting exam with ID:", exam._id);

      if (!window.confirm(`Are you sure you want to delete the exam "${exam.title}"? This action cannot be undone.`)) {
        return;
      }

      const sessionId = localStorage.getItem("sessionId");
      if (!sessionId) {
        alert('Authentication required. Please log in again.');
        return;
      }

      const response = await apiRequest(
        EndPOINTS.deleteExam(exam._id),
        null,
        {
          headers: {
            Authorization: sessionId
          }
        }
      );

      console.log("Delete exam response:", response);

      alert('Exam deleted successfully!');

      if (handleDelete && typeof handleDelete === 'function') {
        handleDelete(exam._id);
      } else {
        window.location.reload();
      }

    } catch (error) {
      console.error('Error deleting exam:', error);
      alert(`Failed to delete exam: ${error.message || 'Unknown error'}`);
    }
  };

  const canTakeExam = attemptCount < 2 && !exam.completed && !examPassed;
  const isAttemptLimitReached = maxAttemptsReached || attemptCount >= 2;

  const getButtonText = () => {
    if (loadingAttempts) return "Loading...";
    if (examPassed) return "Exam Passed";
    if (isAttemptLimitReached) return "Attempt Limit Reached";
    if (attemptCount === 1) return "Start Second Attempt";
    return "Start Exam";
  };

  const formatScore = (score, total) => {
    if (!total) return "0%";
    return `${Math.round((score / total) * 100)}%`;
  };

  return (
    <Card sx={{ mb: 3, position: 'relative', border: examPassed ? '2px solid #4caf50' : undefined }}>
      {exam.completed && (
        <Chip
          label="Completed"
          color="success"
          size="small"
          icon={<CheckCircle />}
          sx={{ position: 'absolute', top: 10, right: 10 }}
        />
      )}

      {examPassed && (
        <Chip
          label={bestPercentage ? `Passed (${bestPercentage}%)` : "Passed"}
          color="success"
          size="small"
          icon={<Verified />}
          sx={{ position: 'absolute', top: 10, right: exam.completed ? 110 : 10 }}
        />
      )}

      {attemptCount > 0 && !examPassed && (
        <Chip
          label={`Attempts: ${attemptCount}/2`}
          color={attemptCount >= 2 ? "error" : "warning"}
          size="small"
          icon={<History />}
          sx={{ position: 'absolute', top: 10, right: exam.completed ? 110 : 10 }}
        />
      )}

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
            label={`${totalQuestions || 0} questions`}
            variant="outlined"
            size="small"
          />
          <Chip
            label={`Passing: ${exam.passingScore ?? 0}%`}
            variant="outlined"
            size="small"
          />
        </Box>

        {examPassed && bestPercentage && (
          <Box sx={{ mt: 2, p: 1, bgcolor: 'success.light', borderRadius: 1 }}>
            <Typography variant="body2" color="text.primary">
              <strong>Passed with score: {bestPercentage}%</strong>
            </Typography>
          </Box>
        )}
      </CardContent>

      <CardActions sx={{ display: 'flex', flexDirection: 'column', width: '100%', gap: 1, padding: 2 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', width: '100%', gap: 1, mb: isAdmin ? 1 : 0 }}>
          {/* Admin buttons - now shown regardless of exam state */}
          {isAdmin && (
            <>
              <Button
                variant="contained"
                color="primary"
                onClick={() => navigate(`/exam/${exam._id}/add-question`)}
              >
                Manage Exam
              </Button>
              <Button
                variant="contained"
                color="error"
                onClick={deleteExam}
              >
                Delete Exam
              </Button>
            </>
          )}

          {/* User action buttons based on exam state */}
          {exam.completed ? (
            <Button
              variant="outlined"
              onClick={() => navigate(`/exam-results/${exam._id}`)}
            >
              View Results
            </Button>
          ) : loadingAttempts ? (
            <Button
              variant="contained"
              color="primary"
              disabled
              startIcon={<CircularProgress size={20} color="inherit" />}
            >
              Loading...
            </Button>
          ) : examPassed ? (
            <>
              <Button
                variant="outlined"
                color="success"
                disabled
                startIcon={<Verified />}
              >
                Exam Passed
              </Button>
              <Button
                variant="outlined"
                onClick={() => navigate(`/exam-results/${exam._id}`)}
              >
                View Results
              </Button>
            </>
          ) : isAttemptLimitReached ? (
            <>
              <Button
                variant="outlined"
                color="error"
                disabled
                startIcon={<History />}
              >
                Attempt Limit Reached
              </Button>
              <Button
                variant="outlined"
                onClick={handleViewAttemptHistory}
              >
                View Attempts
              </Button>
            </>
          ) : (
            <Button
              variant="contained"
              color="primary"
              onClick={handleStartExam}
              startIcon={attemptCount === 1 ? <Refresh /> : null}
            >
              {getButtonText()}
            </Button>
          )}
        </Box>

        {attemptCount > 0 && !exam.completed && !isAttemptLimitReached && !examPassed && (
          <Button
            variant="outlined"
            onClick={() => navigate(`/exam-results/${exam._id}`)}
          >
            View Previous Results
          </Button>
        )}
      </CardActions>

      <Dialog open={openDialog} onClose={handleClose}>
        <DialogTitle>
          {examPassed
            ? "Exam Already Passed"
            : isSecondAttempt
              ? "Start Second Attempt"
              : "Start Exam Confirmation"}
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            {examPassed ? (
              <>
                You have already passed the "{exam.title}" exam with a score of {bestPercentage}%.
                According to the rules, you cannot retake an exam that you have already passed.
                You can view your results and performance details.
              </>
            ) : isSecondAttempt ? (
              <>
                This will be your <strong>second and final attempt</strong> for "{exam.title}".
                The exam has {totalQuestions} questions and must be completed within {exam.duration} minutes.
                Once started, the timer cannot be paused. Are you ready to begin your final attempt?
              </>
            ) : (
              <>
                You are about to start the "{exam.title}" exam. This exam has {totalQuestions} questions and
                must be completed within {exam.duration} minutes. Once started, the timer cannot be paused.
                You will have a maximum of 2 attempts for this exam. Are you ready to begin?
              </>
            )}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} color="primary">Cancel</Button>
          {examPassed ? (
            <Button
              onClick={() => {
                handleClose();
                navigate(`/exam-results/${exam._id}`);
              }}
              color="primary"
              variant="contained"
            >
              View Results
            </Button>
          ) : (
            <Button onClick={handleConfirm} color="primary" variant="contained">
              {isSecondAttempt ? "Start Final Attempt" : "Start Exam"}
            </Button>
          )}
        </DialogActions>
      </Dialog>

      <Dialog open={openAttemptsDialog} onClose={handleAttemptsDialogClose}>
        <DialogTitle>Exam Attempt History</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            You have reached the maximum limit of 2 attempts for this exam.
          </DialogContentText>

          {attemptHistory.length > 0 ? (
            <List>
              {attemptHistory.map((attempt, index) => (
                <React.Fragment key={attempt._id || index}>
                  <ListItem>
                    <ListItemText
                      primary={`Attempt ${attempt.attemptNumber}`}
                      secondary={
                        <>
                          <Typography variant="body2" component="span">
                            Score: {formatScore(attempt.score, attempt.totalQuestions)}
                          </Typography>
                          <br />
                          <Typography variant="body2" component="span">
                            Status: {attempt.status}
                          </Typography>
                        </>
                      }
                    />
                  </ListItem>
                  {index < attemptHistory.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          ) : (
            <Typography>No attempt history available.</Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleAttemptsDialogClose} color="primary">Close</Button>
          <Button
            onClick={() => {
              handleAttemptsDialogClose();
              navigate(`/exam-results/${exam._id}`);
            }}
            color="primary"
            variant="contained"
          >
            View Detailed Results
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
};

export default ExamCard;

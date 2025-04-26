import React, { useState, useEffect } from 'react';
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
  Divider
} from '@mui/material';
import {
  AccessTime,
  Help,
  CheckCircle,
  Refresh,
  History,
  Verified,
  Block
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

  const user = JSON.parse(localStorage.getItem("user"));
  const isAdmin = user?.isAdmin;
  const sessionId = localStorage.getItem("sessionId");

  const totalQuestions =
    (exam.sections?.mcqs?.length || 0) +
    (exam.sections?.shortAnswers?.length || 0);

  // Fetch the number of attempts for this exam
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

          // Set exam pass status
          if (response.userStatus) {
            setExamPassed(response.userStatus.hasPassed || false);
            setBestScore(response.userStatus.bestScore);
            setBestPercentage(response.userStatus.bestPercentage);
          }

          // Check if any attempt has passed the exam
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

  const handleStartExam = async () => {
    // If exam is already passed, show message dialog
    if (examPassed) {
      setOpenDialog(true);
      return;
    }

    try {
      setLoadingAttempts(true);
      // Check eligibility before showing confirmation dialog
      await apiRequest(EndPOINTS.checkExamEligibility(exam._id), null, {
        Authorization: sessionId,
      });
      
      setOpenDialog(true);
      setIsSecondAttempt(attemptCount === 1);
    } catch (error) {
      if (error.message.includes('403')) {
        // Exam is already passed
        setExamPassed(true);
        setOpenDialog(true);
      } else {
        console.error('Error checking exam eligibility:', error);
        alert(`Error: ${error.message || 'Failed to check exam eligibility'}`);
      }
    } finally {
      setLoadingAttempts(false);
    }
  };

  const handleConfirm = () => {
    setOpenDialog(false);
    
    // If exam is passed, don't navigate to exam
    if (examPassed) {
      return;
    }
    
    // For second attempt, use the newAttempt=true parameter in the URL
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

  // Determine if the user can take the exam
  const canTakeExam = attemptCount < 2 && !exam.completed && !examPassed;
  const isAttemptLimitReached = maxAttemptsReached || attemptCount >= 2;

  // Determine button text based on attempt count and pass status
  const getButtonText = () => {
    if (loadingAttempts) return "Loading...";
    if (examPassed) return "Exam Passed";
    if (isAttemptLimitReached) return "Attempt Limit Reached";
    if (attemptCount === 1) return "Start Second Attempt";
    return "Start Exam";
  };

  // Format score as percentage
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
          label="Passed"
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
            label={`${totalQuestions} questions`}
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

      <CardActions>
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

        {/* Show View Results button if there are previous attempts */}
        {attemptCount > 0 && !exam.completed && !isAttemptLimitReached && !examPassed && (
          <Button
            variant="outlined"
            onClick={() => navigate(`/exam-results/${exam._id}`)}
          >
            View Previous Results
          </Button>
        )}

        {/* Add Question Button for Admin */}
        {isAdmin && (
          <Button variant="outlined" onClick={() => navigate(`/exam/${exam._id}/add-question`)}>
            Add Question
          </Button>
        )}

        {showDeleteButton && (
          <Button
            variant="outlined"
            color="error"
            onClick={() => handleDelete(exam._id)}
          >
            Delete
          </Button>
        )}
      </CardActions>

      {/* Confirmation Dialog for Starting Exam or Exam Passed Message */}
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

      {/* Dialog for showing attempt history */}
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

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
  AddCircleOutline,
  Visibility,
  VisibilityOff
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
  const [examAttendanceCount, setExamAttendanceCount] = useState(null);
  const [loadingAttendanceCount, setLoadingAttendanceCount] = useState(false);

  const user = JSON.parse(localStorage.getItem("user") || '{}');
  const isAdmin = user?.role === 'admin' || user?.isAdmin === true;
  const sessionId = localStorage.getItem("sessionId");

  // Helper function to check if an exam is published
  const isExamPublished = (exam) => {
    // Check for various ways the backend might represent published status
    if (exam.status === "PUBLISHED") return true;
    if (exam.isPublished === true) return true;
    if (exam.published === true) return true;
    return false;
  };

  const totalQuestions = useMemo(() => {
    console.log('ExamCard - Calculating totalQuestions for exam:', exam.title || 'Unknown');
    
    // First check for the new API format
    if (typeof exam.totalQuestions === 'number') {
      console.log('ExamCard - Using direct totalQuestions property:', exam.totalQuestions);
      return exam.totalQuestions;
    }
    
    if (typeof exam.questionCount === 'number') {
      console.log('ExamCard - Using questionCount property:', exam.questionCount);
      return exam.questionCount;
    }
    
    // Check for userStatus which might contain question count
    if (exam.userStatus && typeof exam.userStatus.totalQuestions === 'number') {
      console.log('ExamCard - Using userStatus.totalQuestions:', exam.userStatus.totalQuestions);
      return exam.userStatus.totalQuestions;
    }
    
    // Fall back to older formats
    const mcqsCount = exam.sections?.mcqs?.length || 0;
    const shortAnswersCount = exam.sections?.shortAnswers?.length || 0;
    if (mcqsCount > 0 || shortAnswersCount > 0) {
      console.log('ExamCard - Using sections count - MCQs:', mcqsCount, 'Short Answers:', shortAnswersCount);
      return mcqsCount + shortAnswersCount;
    }
    
    if (Array.isArray(exam.questions)) {
      console.log('ExamCard - Using questions array length:', exam.questions.length);
      return exam.questions.length;
    }
    
    if (exam.attempts && exam.attempts[0] && exam.attempts[0].totalQuestions) {
      console.log('ExamCard - Using attempts totalQuestions:', exam.attempts[0].totalQuestions);
      return exam.attempts[0].totalQuestions;
    }
    
    console.log('ExamCard - Could not determine question count, defaulting to 0');
    return 0;
  }, [exam]);

  useEffect(() => {
    const fetchAttemptCount = async () => {
      if (!exam._id) return;

      setLoadingAttempts(true);
      try {
        // Check if exam already has userStatus data from the new API format
        if (exam.userStatus) {
          console.log('ExamCard - Using userStatus data from exam object:', exam.userStatus);
          
          // Set attempt count from userStatus
          if (exam.userStatus.attemptCount !== undefined) {
            setAttemptCount(exam.userStatus.attemptCount);
          }
          
          // Set max attempts reached
          if (exam.userStatus.canAttempt === false && exam.userStatus.remainingAttempts === 0) {
            setMaxAttemptsReached(true);
          } else {
            setMaxAttemptsReached(false);
          }
          
          // Set exam passed status
          if (exam.userStatus.bestPercentage) {
            const percentage = parseFloat(exam.userStatus.bestPercentage);
            if (percentage >= 60) { // Assuming 60% is passing
              setExamPassed(true);
            }
          }
          
          // Set best score and percentage
          if (exam.userStatus.bestScore !== undefined) {
            setBestScore(exam.userStatus.bestScore);
          }
          if (exam.userStatus.bestPercentage !== undefined) {
            setBestPercentage(exam.userStatus.bestPercentage);
          }
          
          setLoadingAttempts(false);
          return;
        }
        
        // Fall back to the old API call if userStatus is not available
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
  }, [exam._id, sessionId, exam.userStatus]);

  useEffect(() => {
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
    
    if (currentRole === 'admin' && user?.role !== 'admin') {
      console.warn("Admin role mismatch detected. Refreshing page to update user data...");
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
      
      // First attempt to cancel any in-progress attempts to prevent DuplicateKeyError
      try {
        const examAttendanceApi = await import('../api/examAttendanceApi').then(module => module.default);
        await examAttendanceApi.cancelInProgressAttempt(exam._id);
        console.log("Successfully canceled any in-progress attempts");
      } catch (cancelError) {
        console.warn("Attempt to cancel in-progress attempts (non-critical):", cancelError.message);
        // Continue anyway - the endpoint might be unavailable but we can still try
      }
      
      const response = await apiRequest(EndPOINTS.examAttend(exam._id), null, {
        headers: {
          Authorization: sessionId
        }
      });
      
      console.log("Exam start response:", response);

      if (response && response.userStatus && response.userStatus.hasPassed) {
        setExamPassed(true);
      }

      setOpenDialog(true);
      setIsSecondAttempt(attemptCount === 1);
    } catch (error) {
      if (error.message && error.message.includes('403')) {
        setExamPassed(true);
        setOpenDialog(true);
      } else if (error.response?.data?.error === 'DuplicateKeyError' || 
                 (error.response?.data?.message && error.response.data.message.includes("already have an attempt"))) {
        // If we still get a DuplicateKeyError, try emergency recovery
        console.error("DuplicateKeyError detected, attempting emergency recovery");
        try {
          const examAttendanceApi = await import('../api/examAttendanceApi').then(module => module.default);
          await examAttendanceApi.cancelInProgressAttempt(exam._id);
          
          // Retry after cleanup
          const retryResponse = await apiRequest(EndPOINTS.examAttend(exam._id), null, {
            headers: {
              Authorization: sessionId
            }
          });
          
          console.log("Exam start retry response:", retryResponse);
          setOpenDialog(true);
          setIsSecondAttempt(attemptCount === 1);
        } catch (retryError) {
          console.error('Emergency recovery failed:', retryError);
          alert("The system detected you already have an exam in progress. Please try again in a few minutes or contact support if the issue persists.");
        }
      } else {
        console.error('Error starting exam:', error);
        alert(`Error: ${error.response?.data?.message || error.message || 'Failed to start exam'}`);
      }
    } finally {
      setLoadingAttempts(false);
    }
  };

  const handleConfirm = async () => {
    setOpenDialog(false);

    if (examPassed) {
      return;
    }

    // First cancel all in-progress attempts before navigation
    try {
      setLoadingAttempts(true);
      // Import and use the examAttendanceApi
      const examAttendanceApi = await import('../api/examAttendanceApi').then(module => module.default);
      await examAttendanceApi.cancelAllInProgressAttempts();
      console.log("Successfully canceled all in-progress attempts before navigating to exam");
    } catch (cancelError) {
      console.warn("Attempt to cancel in-progress attempts failed:", cancelError.message);
      // Continue anyway - we'll handle recovery in the exam page if needed
    } finally {
      setLoadingAttempts(false);
    }

    if (isSecondAttempt) {
      // Use the direct path to trigger the new-attempt endpoint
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

  const handleUnpublishExam = async () => {
    try {
      console.log("Unpublishing exam with ID:", exam._id);

      // Enhanced confirmation message that clarifies unpublishing is possible even after attendance
      const confirmMessage = `Are you sure you want to unpublish the exam "${exam.title}"?\n\n` +
        `This action will:\n` +
        `• Make the exam inaccessible to new students\n` +
        `• Not affect students who have already attended the exam\n` +
        `• Preserve all existing attendance records and results\n\n` +
        `Do you want to proceed?`;

      if (!window.confirm(confirmMessage)) {
        return;
      }

      const sessionId = localStorage.getItem("sessionId");
      if (!sessionId) {
        alert('Authentication required. Please log in again.');
        return;
      }

      const response = await apiRequest(
        EndPOINTS.examUnpublish(exam._id),
        null,
        {
          headers: {
            Authorization: sessionId
          }
        }
      );

      console.log("Unpublish exam response:", response);

      alert('Exam unpublished successfully! Students who have already attended will retain their results, but new students cannot access this exam anymore.');
      
      // Reload the page to show updated status without deleting the exam
      window.location.reload();

    } catch (error) {
      console.error('Error unpublishing exam:', error);
      alert(`Failed to unpublish exam: ${error.message || 'Unknown error'}`);
    }
  };

  const handlePublishExam = async () => {
    try {
      console.log("Publishing exam with ID:", exam._id);

      if (!window.confirm(`Are you sure you want to publish the exam "${exam.title}"? This will make it accessible to students.`)) {
        return;
      }

      const sessionId = localStorage.getItem("sessionId");
      if (!sessionId) {
        alert('Authentication required. Please log in again.');
        return;
      }

      const response = await apiRequest(
        EndPOINTS.examPublish(exam._id),
        null,
        {
          headers: {
            Authorization: sessionId
          }
        }
      );

      console.log("Publish exam response:", response);

      alert('Exam published successfully!');
      
      // Reload the page to show updated status without deleting the exam
      window.location.reload();

    } catch (error) {
      console.error('Error publishing exam:', error);
      alert(`Failed to publish exam: ${error.message || 'Unknown error'}`);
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

  // Function to fetch exam attendance count
  const fetchExamAttendanceCount = async () => {
    if (!exam._id || !isAdmin || loadingAttendanceCount) return;
    
    try {
      setLoadingAttendanceCount(true);
      const response = await apiRequest(
        EndPOINTS.adminExamHistory,
        null,
        {
          headers: {
            Authorization: sessionId
          }
        }
      );
      
      if (response && response.history) {
        // Count unique students who have attended this specific exam
        const attendanceForThisExam = response.history.filter(record => 
          record.examId === exam._id || record.examTitle === exam.title
        );
        
        // Get unique students by email/userId
        const uniqueStudents = new Set();
        attendanceForThisExam.forEach(record => {
          if (record.user && record.user.email) {
            uniqueStudents.add(record.user.email);
          }
        });
        
        setExamAttendanceCount({
          totalAttempts: attendanceForThisExam.length,
          uniqueStudents: uniqueStudents.size
        });
      }
    } catch (error) {
      console.error('Error fetching attendance count:', error);
      // Don't show error to user as this is just for information
    } finally {
      setLoadingAttendanceCount(false);
    }
  };

  // Fetch attendance count when admin hovers over unpublish button
  const handleUnpublishButtonHover = () => {
    if (isAdmin && isExamPublished(exam)) {
      fetchExamAttendanceCount();
    }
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

      {/* Display a dedicated Approved status chip */}
      {exam.status === "APPROVED" && (
        <Chip
          label="Approved"
          color="primary"
          size="small"
          icon={<CheckCircle />}
          sx={{ position: 'absolute', top: 45, right: 10 }}
        />
      )}

      {isExamPublished(exam) && (
        <Chip
          label="Published"
          color="info"
          size="small"
          icon={<Visibility />}
          sx={{ position: 'absolute', top: 10, right: exam.completed || examPassed ? 200 : 10 }}
        />
      )}

      {!isExamPublished(exam) && exam.status === "APPROVED" && (
        <Chip
          label="Unpublished"
          color="default"
          size="small"
          icon={<VisibilityOff />}
          sx={{ position: 'absolute', top: 10, right: exam.completed || examPassed ? 200 : 10 }}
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
            label={`Passing: ${
              exam.passingMarks && exam.totalMarks 
                ? Math.round((exam.passingMarks / exam.totalMarks) * 100)
                : exam.passingScore ?? 60
            }%`}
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
          {isAdmin && (
            <>
              <Button
                variant="contained"
                color="primary"
                onClick={() => navigate(`/manage-exam-questions/${exam._id}`)}
              >
                Manage Exam
              </Button>
              
              {/* Add Edit Exam button here */}
              <Button
                variant="contained"
                color="info"
                onClick={() => navigate(`/edit-exam/${exam._id}`)}
                startIcon={<Edit />}
              >
                Edit Exam
              </Button>
              
              {isExamPublished(exam) && (
                <Button
                  variant="contained"
                  color="warning"
                  onClick={handleUnpublishExam}
                  startIcon={<VisibilityOff />}
                  onMouseEnter={handleUnpublishButtonHover}
                >
                  Unpublish
                </Button>
              )}

              {!isExamPublished(exam) && (
                <Button
                  variant="contained"
                  color="success"
                  onClick={handlePublishExam}
                  startIcon={<Visibility />}
                >
                  Publish
                </Button>
              )}
              
              <Button
                variant="contained"
                color="error"
                onClick={deleteExam}
              >
                Delete Exam
              </Button>
            </>
          )}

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

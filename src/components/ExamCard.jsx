import React, { useState } from 'react';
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
  DialogActions
} from '@mui/material';
import {
  AccessTime,
  Help,
  CheckCircle
} from '@mui/icons-material';

const ExamCard = ({ exam, showDeleteButton, handleDelete }) => {
  const navigate = useNavigate();
  const [openDialog, setOpenDialog] = useState(false);

  const user = JSON.parse(localStorage.getItem("user"));
const isAdmin = user?.isAdmin;

  const totalQuestions =
    (exam.sections?.mcqs?.length || 0) +
    (exam.sections?.shortAnswers?.length || 0);

  const handleStartExam = () => {
    setOpenDialog(true);
  };

  const handleConfirm = () => {
    setOpenDialog(false);
    navigate(`/attend-exam/${exam._id}`);
  };

  const handleClose = () => {
    setOpenDialog(false);
  };

  return (
    <Card sx={{ mb: 3, position: 'relative' }}>
      {exam.completed && (
        <Chip
          label="Completed"
          color="success"
          size="small"
          icon={<CheckCircle />}
          sx={{ position: 'absolute', top: 10, right: 10 }}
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
      </CardContent>

      <CardActions>
        {exam.completed ? (
          <Button
            variant="outlined"
            onClick={() => navigate(`/exam-results/${exam._id}`)}
          >
            View Results
          </Button>
        ) : (
          <Button
            variant="contained"
            color="primary"
            onClick={handleStartExam}
          >
            Start Exam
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

      <Dialog open={openDialog} onClose={handleClose}>
        <DialogTitle>Start Exam Confirmation</DialogTitle>
        <DialogContent>
          <DialogContentText>
            You are about to start the "{exam.title}" exam. This exam has {totalQuestions} questions and
            must be completed within {exam.duration} minutes. Once started, the timer cannot be paused.
            Are you ready to begin?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} color="primary">Cancel</Button>
          <Button onClick={handleConfirm} color="primary" variant="contained">
            Start Exam
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
};

export default ExamCard;

import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { apiRequest } from '../config/api'
import { EndPOINTS } from '../config/endpoints'

// MUI components for better UI
import {
  Box, Card, CardContent, Typography, Button, CircularProgress,
  Radio, RadioGroup, FormControlLabel, TextField, Paper, Divider,
  Stepper, Step, StepLabel, Alert, LinearProgress, Container, Grid,
  IconButton, Chip, Tooltip, Pagination
} from '@mui/material';
import {
  ArrowForward, ArrowBack, Check, Delete, Add, Timer, Help,
  FirstPage, LastPage, Refresh
} from '@mui/icons-material';

const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || '';

const QuestionList = () => {
  const { examId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Check if this is a new attempt by parsing URL parameters
  const queryParams = new URLSearchParams(location.search);
  const isNewAttempt = queryParams.get('newAttempt') === 'true';

  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [userAnswers, setUserAnswers] = useState({});
  const [submittedAnswers, setSubmittedAnswers] = useState({}); // Track submitted answers
  const [currentIndex, setCurrentIndex] = useState(0);
  const [examCompleted, setExamCompleted] = useState(false);
  const [results, setResults] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);
  const [examTitle, setExamTitle] = useState("");

  // Pagination state for admin view
  const [page, setPage] = useState(1);
  const [questionsPerPage] = useState(2); // Show 2 questions per page in admin view

  const user = JSON.parse(localStorage.getItem("user"));
  const isAdmin = user?.role === "admin";

  // Calculate pagination values for admin view
  const indexOfLastQuestion = page * questionsPerPage;
  const indexOfFirstQuestion = indexOfLastQuestion - questionsPerPage;
  const currentQuestions = questions.slice(indexOfFirstQuestion, indexOfLastQuestion);
  const totalPages = Math.ceil(questions.length / questionsPerPage);

  // Handle page change in admin view
  const handlePageChange = (event, value) => {
    setPage(value);
  };

  const startExamSession = useCallback(async () => {
    try {
      const sessionId = localStorage.getItem('sessionId');
      if (!sessionId) {
        alert("You must be logged in to start the exam");
        return;
      }
      
      const page = 1;  // You can change this as per the requirement
      const limit = 1;
      
      // Add the newAttempt parameter if this is a second attempt
      const endpoint = isNewAttempt 
        ? { 
            ...EndPOINTS.examAttend(examId, page, limit),
            url: `${EndPOINTS.examAttend(examId, page, limit).url}&newAttempt=true` 
          }
        : EndPOINTS.examAttend(examId, page, limit);
      
      const response = await apiRequest(endpoint, null, {
        headers: {
          Authorization: sessionId
        }
      });

      console.log("Exam session started:", response, isNewAttempt ? "(New Attempt)" : "");

      // If the response includes exam duration, set it
      if (response?.data?.duration) {
        setTimeLeft(response.data.duration * 60); // Convert to seconds
      } else if (response?.duration) {
        setTimeLeft(response.duration * 60); // Convert to seconds
      }
    } catch (error) {
      console.error("Error starting exam session:", error);
      alert("Failed to start exam session. Please try again.");
    }
  }, [examId, isNewAttempt]);

  const fetchQuestions = useCallback(async () => {
    try {
      setLoading(true);
      console.log(`Fetching questions for exam ID: ${examId}`);

      const sessionId = localStorage.getItem('sessionId');
      const token = localStorage.getItem('token');
      const authHeader = token || sessionId;

      if (!authHeader) {
        console.error("No authentication token found");
        alert("Authentication required. Please log in again.");
        navigate('/login');
        return;
      }

      console.log("Using auth header:", authHeader);

      const response = await apiRequest(EndPOINTS.examQuestions(examId), {
        headers: {
          Authorization: sessionId,
          'Content-Type': 'application/json'
        }
      });

      console.log("Exam data:", response);

      const data = response;

      if (!data) {
        console.log("No content returned from API");
        setQuestions([]);
        return;
      }

      // Set exam title if available
      if (data.title) {
        setExamTitle(data.title);
      }

      // Set exam duration if available
      if (data.duration && !isAdmin) {
        setTimeLeft(data.duration * 60); // Convert to seconds
      }
      if (data.sections && data.sections.mcqs && Array.isArray(data.sections.mcqs)) {
        console.log("Found questions in sections.mcqs:", data.sections.mcqs.length);
        setQuestions(data.sections.mcqs);
        return;
      }

      // Fall back to other possible structures
      if (data && Array.isArray(data.questions)) {
        setQuestions(data.questions);
      } else if (Array.isArray(data)) {
        setQuestions(data);
      } else if (data && typeof data === 'object') {
        if (data.questions) {
          setQuestions(Array.isArray(data.questions) ? data.questions : [data.questions]);
        } else {
          // Try to extract questions from exam object
          const possibleQuestions = [];
          for (const key in data) {
            if (key.includes('question') || (Array.isArray(data[key]) &&
              data[key].length > 0 && data[key][0].type)) {
              possibleQuestions.push(...(Array.isArray(data[key]) ? data[key] : [data[key]]));
            }
          }
          if (possibleQuestions.length > 0) {
            setQuestions(possibleQuestions);
          } else {
            console.error("Could not find questions in response:", data);
            setQuestions([]);
          }
        }
      } else {
        console.error("Unexpected response format:", data);
        setQuestions([]);
      }
    } catch (error) {
      console.error("Error fetching questions:", error);
      if (error.response && error.response.status === 401) {
        alert("Authentication expired or invalid. Please log in again.");
        navigate('/login');
      } else {
        alert("Failed to fetch questions. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, [examId, navigate, isAdmin]);

  useEffect(() => {
    let timer;
    if (timeLeft && timeLeft > 0 && !examCompleted && !isAdmin) {
      timer = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            const autoSubmit = async () => {
              try {
                setLoading(true);
                const sessionId = localStorage.getItem('sessionId');
                if (sessionId) {
                  // Submit all answers before completing the exam
                  await submitAllRemainingAnswers();
                  
                  await apiRequest(
                    EndPOINTS.completeExam(examId),
                    { isNewAttempt },
                    { headers: { 'Authorization': sessionId } }
                  );
                  setExamCompleted(true);
                }
              } catch (error) {
                console.error("Auto-submit error:", error);
              } finally {
                setLoading(false);
              }
            };
            autoSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [timeLeft, examCompleted, isAdmin, examId, userAnswers, isNewAttempt]);

  useEffect(() => {
    if (examId && !isAdmin) {
      startExamSession();
    }
    fetchQuestions();
    
    // If this is a new attempt, make sure we reset any previous answers
    if (isNewAttempt) {
      setUserAnswers({});
      setSubmittedAnswers({});
      setExamCompleted(false);
      setResults(null);
    }
  }, [examId, isAdmin, fetchQuestions, startExamSession, isNewAttempt]);

  const handleDelete = async (id) => {
    try {
      const sessionId = localStorage.getItem('sessionId');
      const token = localStorage.getItem('token');
      const authHeader = token || sessionId;

      if (!authHeader) {
        alert("Authentication required. Please log in again.");
        navigate('/login');
        return;
      }

      await apiRequest(EndPOINTS.deleteExam(id), {
        headers: {
          Authorization: authHeader
        }
      });

      setQuestions((prev) => prev.filter((q) => q._id !== id));
      alert("Question deleted successfully!");
    } catch (error) {
      console.error("Error deleting question:", error);
      if (error.response && error.response.status === 401) {
        alert("Authentication expired. Please log in again.");
        navigate('/login');
      } else {
        alert("Failed to delete question. Please try again.");
      }
    }
  };

  const handleAnswerChange = (questionId, answer) => {
    setUserAnswers((prev) => ({
      ...prev,
      [questionId]: answer,
    }));
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };
  
  // Function to submit a single answer
  const submitAnswer = async (questionId, answer) => {
    try {
      const sessionId = localStorage.getItem('sessionId');
      
      if (!sessionId) {
        return false;
      }
      
      const answerData = {
        questionId,
        selectedAnswer: answer,
        isNewAttempt: isNewAttempt
      };
      
      console.log(`Submitting answer for question ${questionId}:`, answerData);
      
      const response = await apiRequest(
        EndPOINTS.answerSubmit(examId),
        answerData,
        {
          headers: {
            'Authorization': sessionId,
            'Content-Type': 'application/json'
          }
        }
      );
      
      // Mark this answer as submitted
      setSubmittedAnswers(prev => ({
        ...prev,
        [questionId]: true
      }));
      
      console.log(`Answer submission successful for question ${questionId}:`, response);
      return true;
    } catch (error) {
      console.error(`Error submitting answer for question ${questionId}:`, error);
      return false;
    }
  };

  // Submit all answers that haven't been submitted yet - with improved handling
  const submitAllRemainingAnswers = async () => {
    try {
      // First, make sure we're only tracking answers for questions that actually exist
      const validQuestionIds = questions.map(q => q._id);
      
      // For any unanswered questions, set a default placeholder answer
      // This ensures all questions have an answer for both first and second attempts
      const allAnswers = { ...userAnswers };
      
      // Ensure every question has an answer (even if it's a placeholder)
      validQuestionIds.forEach(questionId => {
        if (!allAnswers[questionId]) {
          // Use a placeholder value or empty string depending on question type
          const question = questions.find(q => q._id === questionId);
          if (question?.type === "MCQ" && question?.options?.length > 0) {
            // For MCQs, use the first option as default if nothing selected
            allAnswers[questionId] = question.options[0];
          } else {
            // For other types, use empty string
            allAnswers[questionId] = "";
          }
        }
      });
      
      // Find valid questions that haven't been submitted yet
      const unsubmittedAnswers = validQuestionIds.filter(
        questionId => !submittedAnswers[questionId]
      );
      
      console.log(`Found ${unsubmittedAnswers.length} questions to submit answers for`);
      console.log(`Total questions: ${questions.length}, Answers ready: ${Object.keys(allAnswers).length}`);
      
      if (unsubmittedAnswers.length > 0) {
        // Show the loading indicator while submitting answers
        setLoading(true);
        
        // Show a message that answers are being submitted
        console.log(`Submitting answers for ${unsubmittedAnswers.length} questions...`);
        
        // Submit each answer sequentially with proper waiting between requests
        for (const questionId of unsubmittedAnswers) {
          console.log(`Submitting answer for question ${questionId}...`);
          
          // First attempt
          let success = false;
          try {
            const sessionId = localStorage.getItem('sessionId');
            
            if (!sessionId) {
              console.error("No session ID found for answer submission");
              continue;
            }
            
            const answerData = {
              questionId,
              selectedAnswer: allAnswers[questionId],
              isNewAttempt: isNewAttempt
            };
            
            console.log(`Submitting answer for question ${questionId}:`, answerData);
            
            const response = await apiRequest(
              EndPOINTS.answerSubmit(examId),
              answerData,
              {
                headers: {
                  'Authorization': sessionId,
                  'Content-Type': 'application/json'
                }
              }
            );
            
            // Introduce a small delay between API calls to prevent race conditions
            await new Promise(resolve => setTimeout(resolve, 300));
            
            // Mark this answer as submitted
            setSubmittedAnswers(prev => ({
              ...prev,
              [questionId]: true
            }));
            
            console.log(`Answer submission successful for question ${questionId}:`, response);
            success = true;
          } catch (error) {
            console.error(`Error submitting answer for question ${questionId}:`, error);
            success = false;
          }
          
          // If submission fails, retry up to 2 more times
          let retryCount = 0;
          while (!success && retryCount < 2) {
            retryCount++;
            console.warn(`Retry #${retryCount} for question ${questionId}...`);
            
            try {
              // Wait longer between retries
              await new Promise(resolve => setTimeout(resolve, 500 * retryCount));
              
              const sessionId = localStorage.getItem('sessionId');
              if (!sessionId) continue;
              
              const answerData = {
                questionId,
                selectedAnswer: allAnswers[questionId],
                isNewAttempt: isNewAttempt
              };
              
              const response = await apiRequest(
                EndPOINTS.answerSubmit(examId),
                answerData,
                {
                  headers: {
                    'Authorization': sessionId,
                    'Content-Type': 'application/json'
                  }
                }
              );
              
              // Introduce a small delay between API calls
              await new Promise(resolve => setTimeout(resolve, 300));
              
              // Mark this answer as submitted
              setSubmittedAnswers(prev => ({
                ...prev,
                [questionId]: true
              }));
              
              console.log(`Retry #${retryCount} successful for question ${questionId}:`, response);
              success = true;
              break;
            } catch (error) {
              console.error(`Retry #${retryCount} failed for question ${questionId}:`, error);
              success = false;
            }
          }
          
          if (!success) {
            console.error(`All submission attempts failed for question ${questionId}`);
          }
        }
      }
      
      // Final verification
      const submittedAnswerIds = Object.keys(submittedAnswers).filter(id => submittedAnswers[id]);
      const uniqueSubmittedAnswerIds = new Set(submittedAnswerIds);
      
      console.log(`Verification - Questions: ${questions.length}, Submitted answers: ${uniqueSubmittedAnswerIds.size}`);
      
      // Consider success if all questions have at least some answer submitted
      const allQuestionsAnswered = validQuestionIds.every(id => uniqueSubmittedAnswerIds.has(id));
      
      return allQuestionsAnswered;
    } catch (error) {
      console.error("Error submitting all remaining answers:", error);
      return false;
    } finally {
      // Reset loading state only if this function was called directly (not from handleSubmit)
      if (setLoading && !document.hidden) {
        setLoading(false);
      }
    }
  };

  const handleNext = async () => {
    try {
      const currentQuestion = questions[currentIndex];
      if (!userAnswers[currentQuestion._id]) {
        return alert("Please select an answer before proceeding");
      }

      setLoading(true);
      
      // Submit the answer for the current question
      const success = await submitAnswer(
        currentQuestion._id,
        userAnswers[currentQuestion._id]
      );
      
      if (!success) {
        alert("Failed to submit answer. Please try again.");
        setLoading(false);
        return;
      }
      
      // If this is not the last question, move to the next question
      if (currentIndex < questions.length - 1) {
        setCurrentIndex(currentIndex + 1);
      } else {
        // If this is the last question, ask if they want to complete the exam
        if (window.confirm("Do you want to complete the exam and submit your answers?")) {
          handleSubmit();
        }
      }
      
    } catch (error) {
      console.error("Error submitting answer:", error);
      alert("Failed to submit answer. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = useCallback(async () => {
    try {
      setLoading(true);
      const sessionId = localStorage.getItem('sessionId');
      
      if (!sessionId) {
        alert("You must be logged in to complete the exam");
        setLoading(false);
        return;
      }
     
      console.log("Beginning exam completion process...");
      console.log(`Total questions: ${questions.length}`);
      console.log("Step 1: Submitting all questions' answers");
      
      // FIRST: Make sure all answers are submitted before completing the exam
      let allAnswersSubmitted = false;
      let submissionAttempts = 0;
      
      while (!allAnswersSubmitted && submissionAttempts < 3) {
        submissionAttempts++;
        console.log(`Attempt #${submissionAttempts} to submit all answers...`);
        
        allAnswersSubmitted = await submitAllRemainingAnswers();
        
        if (!allAnswersSubmitted) {
          console.log(`Some answers failed to submit in attempt #${submissionAttempts}, waiting before retry...`);
          // Wait a bit longer between whole-batch retries
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
      
      // No warning checks for mismatched answers - we're ensuring all questions have some answer
      
      console.log("Step 2: All answers submitted, sending exam completion request");
      
      // Allow a short pause before completion to ensure server has processed all answers
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // SECOND: Send the completion request with isNewAttempt flag for second attempts
      const completeResponse = await apiRequest(
        EndPOINTS.completeExam(examId),
        { isNewAttempt: isNewAttempt },
        {
          headers: {
            'Authorization': sessionId,
            'Content-Type': 'application/json'
          }
        }
      );
      
      console.log("Exam completion response:", completeResponse);
      
      if (completeResponse) {
        setExamCompleted(true);
        
        // Set the results directly from the API response
        setResults({
          ...completeResponse,
          // Force passed to true if result is "pass"
          passed: completeResponse.result === "pass" ? true : completeResponse.passed
        });
        
        alert(completeResponse.message || "Exam completed successfully!");
      }
    } catch (error) {
      console.error("Error completing exam:", error);
      alert("Failed to complete exam. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [examId, isNewAttempt, userAnswers, questions]);

  const handleAddQuestion = () => {
    navigate(`/exam/${examId}`);
  };

  const formatTime = (seconds) => {
    if (seconds === null) return "--:--";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const renderResultScreen = () => {
    const score = results?.score || 0;
    const totalQuestions = results?.totalQuestions || questions.length;
    const percentage = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;
    
    // Fix to properly check for pass status from API response
    const isPassed = 
      results?.passed === true || 
      results?.result === 'pass' || 
      results?.result === 'passed' ||
      (typeof results?.percentage === 'string' && parseFloat(results.percentage) >= 60) ||
      (typeof results?.percentage === 'number' && results.percentage >= 60);
    
    console.log("Result pass status:", { 
      result: results?.result, 
      passed: results?.passed, 
      percentage: results?.percentage, 
      isPassed 
    });

    return (
      <Card elevation={3} sx={{ textAlign: 'center', p: 2, backgroundColor: '#f8f9fa' }}>
        <CardContent>
          <Typography variant="h4" fontWeight="bold" color="primary" gutterBottom>
            Exam Completed
          </Typography>

          {results ? (
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', mb: 3 }}>
                <Box sx={{ position: 'relative', display: 'inline-flex' }}>
                  <CircularProgress
                    variant="determinate"
                    value={percentage}
                    size={120}
                    thickness={5}
                    sx={{ color: isPassed ? 'success.main' : 'error.main' }}
                  />
                  <Box
                    sx={{
                      top: 0,
                      left: 0,
                      bottom: 0,
                      right: 0,
                      position: 'absolute',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Typography variant="h5" component="div" fontWeight="bold">
                      {percentage}%
                    </Typography>
                  </Box>
                </Box>
              </Box>

              <Typography variant="h6" gutterBottom>
                Your Score: <Box component="span" fontWeight="bold">{score}/{totalQuestions}</Box>
              </Typography>

              <Chip
                label={isPassed ? "PASSED" : "FAILED"}
                color={isPassed ? "success" : "error"}
                sx={{ fontWeight: 'bold', fontSize: '1rem', py: 2, px: 3, mt: 2, mb: 3 }}
              />
              
              {isNewAttempt && (
                <Chip 
                  icon={<Refresh />}
                  label="Second Attempt"
                  color="primary"
                  variant="outlined"
                  sx={{ ml: 1, fontWeight: 'bold', fontSize: '0.9rem', py: 1.5, px: 2, mt: 2, mb: 3 }}
                />
              )}

              <Box mt={4}>
                <Button
                  variant="contained"
                  color="primary"
                  size="large"
                  onClick={() => navigate('/dashboard')}
                  startIcon={<ArrowBack />}
                  fullWidth
                >
                  Return to Dashboard
                </Button>
              </Box>
            </Box>
          ) : (
            <Box>
              <Alert severity="success" sx={{ mb: 3 }}>
                Your answers have been submitted successfully.
              </Alert>

              <Button
                variant="contained"
                color="primary"
                size="large"
                onClick={() => navigate('/dashboard')}
                startIcon={<ArrowBack />}
                fullWidth
              >
                Return to Dashboard
              </Button>
            </Box>
          )}
        </CardContent>
      </Card>
    );
  };

  if (loading && !questions.length) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <CircularProgress size={60} />
          <Typography variant="h6" sx={{ mt: 2 }}>Loading exam questions...</Typography>
        </Card>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ mt: 3, mb: 5 }}>
      <Card sx={{
        borderRadius: 2,
        overflow: 'hidden',
        boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
        maxWidth: '800px',
        margin: '0 auto'
      }}>
        <Box sx={{
          bgcolor: 'primary.main',
          color: 'white',
          p: 2,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Typography variant="h5" fontWeight="medium">
              {examTitle || "Exam Questions"}
            </Typography>
            {isNewAttempt && (
              <Chip 
                label="Second Attempt" 
                size="small" 
                color="secondary"
                sx={{ ml: 1, fontWeight: 'bold' }}
              />
            )}
          </Box>

          {!isAdmin && !examCompleted && timeLeft !== null && (
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Timer sx={{ mr: 1 }} />
              <Typography variant="h6" fontWeight="bold">
                Time Left: {formatTime(timeLeft)}
              </Typography>
            </Box>
          )}
        </Box>

        <CardContent sx={{ p: 0 }}>
          {isAdmin ? (
            <Box sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h6">Question Management</Typography>
                <Button
                  variant="contained"
                  color="primary"
                  onClick={handleAddQuestion}
                  startIcon={<Add />}
                >
                  Add New Question
                </Button>
              </Box>

              {questions.length === 0 ? (
                <Paper sx={{ p: 4, textAlign: 'center', bgcolor: '#f5f5f5' }}>
                  <Help sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
                  <Typography variant="h6" color="text.secondary">
                    No Questions Added Yet
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Start by adding questions to this exam
                  </Typography>
                </Paper>
              ) : (
                <Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="body2">
                      Total Questions: {questions.length}
                    </Typography>
                    <Typography variant="body2">
                      Showing {indexOfFirstQuestion + 1}-{Math.min(indexOfLastQuestion, questions.length)} of {questions.length}
                    </Typography>
                  </Box>

                  {currentQuestions.map((q, index) => (
                    <Paper
                      key={q._id}
                      elevation={2}
                      sx={{
                        mb: 3,
                        p: 3,
                        borderLeft: '4px solid #3f51b5',
                        transition: 'transform 0.2s',
                        '&:hover': {
                          transform: 'translateY(-3px)',
                          boxShadow: '0 6px 12px rgba(0,0,0,0.1)'
                        }
                      }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                        <Typography variant="h6">
                          Q{indexOfFirstQuestion + index + 1}: {q.questionText || q.text}
                        </Typography>
                        <Chip
                          label={q.type}
                          color={q.type === "MCQ" ? "primary" : "secondary"}
                          size="small"
                        />
                      </Box>

                      {q.type === "MCQ" ? (
                        <Box sx={{ ml: 2 }}>
                          <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                            Options:
                          </Typography>
                          {q.options.map((opt, idx) => (
                            <Box
                              key={idx}
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                mb: 1,
                                p: 1,
                                borderRadius: 1,
                                bgcolor: opt === q.correctAnswer ? 'rgba(76, 175, 80, 0.1)' : 'transparent'
                              }}
                            >
                              <Radio
                                checked={opt === q.correctAnswer}
                                size="small"
                                color="success"
                                disabled
                              />
                              <Typography>{opt}</Typography>
                              {opt === q.correctAnswer && (
                                <Chip
                                  label="Correct"
                                  color="success"
                                  size="small"
                                  sx={{ ml: 1 }}
                                />
                              )}
                            </Box>
                          ))}
                        </Box>
                      ) : (
                        <Box sx={{ ml: 2 }}>
                          <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                            Correct Answer:
                          </Typography>
                          <TextField
                            value={q.correctAnswer}
                            fullWidth
                            variant="outlined"
                            size="small"
                            disabled
                            sx={{ bgcolor: 'rgba(76, 175, 80, 0.1)' }}
                          />
                        </Box>
                      )}

                      <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
                        <Tooltip title="Delete Question">
                          <IconButton
                            onClick={() => handleDelete(q._id)}
                            color="error"
                            size="small"
                            sx={{ border: '1px solid', borderColor: 'error.light' }}
                          >
                            <Delete fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Paper>
                  ))}

                  {questions.length > questionsPerPage && (
                    <Box sx={{
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      mt: 3,
                      gap: 2
                    }}>
                      {/* Previous page button */}
                      <Button
                        variant="outlined"
                        color="primary"
                        disabled={page === 1}
                        onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                        startIcon={<ArrowBack />}
                        size="small"
                      >
                        Previous
                      </Button>

                      {/* Pagination component */}
                      <Pagination
                        count={totalPages}
                        page={page}
                        onChange={handlePageChange}
                        color="primary"
                        size="large"
                        showFirstButton
                        showLastButton
                        sx={{
                          '& .MuiPaginationItem-root': {
                            fontWeight: 'bold'
                          }
                        }}
                      />

                      {/* Next page button */}
                      <Button
                        variant="outlined"
                        color="primary"
                        disabled={page === totalPages}
                        onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
                        endIcon={<ArrowForward />}
                        size="small"
                      >
                        Next
                      </Button>
                    </Box>
                  )}
                </Box>
              )}
            </Box>
          ) : (
            <>
              {examCompleted ? (
                <Box sx={{ p: 3 }}>
                  {renderResultScreen()}
                </Box>
              ) : questions.length > 0 ? (
                <Box>
                  <LinearProgress
                    variant="determinate"
                    value={(currentIndex / questions.length) * 100}
                    sx={{ height: 6 }}
                  />

                  <Box sx={{ px: 3, pt: 3, pb: 1 }}>
                    <Grid container spacing={2} alignItems="center">
                      <Grid item xs={8}>
                        <Typography variant="body2" fontWeight="medium" color="text.secondary">
                          Question {currentIndex + 1} of {questions.length}
                        </Typography>
                      </Grid>
                      <Grid item xs={4} textAlign="right">
                        <Chip
                          label={`${Object.keys(userAnswers).length}/${questions.length} Answered`}
                          color="primary"
                          size="small"
                          variant="outlined"
                        />
                      </Grid>
                    </Grid>
                  </Box>

                  <Box sx={{ px: 3, mb: 2, overflowX: 'auto' }}>
                    <Stepper
                      activeStep={currentIndex}
                      alternativeLabel
                      nonLinear
                      sx={{
                        minWidth: questions.length > 5 ? questions.length * 100 : '100%'
                      }}
                    >
                      {questions.map((q, index) => (
                        <Step key={q._id} completed={!!userAnswers[q._id]}>
                          <StepLabel
                            StepIconProps={{
                              sx: {
                                cursor: 'pointer',
                                color: userAnswers[q._id] ? 'success.main' : 'grey.400'
                              }
                            }}
                            onClick={() => setCurrentIndex(index)}
                          >
                            {`Q${index + 1}`}
                          </StepLabel>
                        </Step>
                      ))}
                    </Stepper>
                  </Box>

                  <Divider />

                  <Box sx={{ p: 2 }}>
                    <Paper elevation={0} sx={{
                      p: 2,
                      bgcolor: '#f8f9fa',
                      borderRadius: 2,
                      maxWidth: '700px',
                      margin: '0 auto'
                    }}>
                      <Typography variant="h6" gutterBottom>
                        {questions[currentIndex].questionText || questions[currentIndex].text}
                      </Typography>

                      {questions[currentIndex].type === "MCQ" ? (
                        <RadioGroup
                          value={userAnswers[questions[currentIndex]._id] || ''}
                          onChange={(e) => handleAnswerChange(questions[currentIndex]._id, e.target.value)}
                        >
                          <Box sx={{ mt: 2 }}>
                            {questions[currentIndex].options.map((opt, idx) => (
                              <Paper
                                key={idx}
                                elevation={0}
                                sx={{
                                  mb: 2,
                                  p: 1,
                                  border: '1px solid',
                                  borderColor: userAnswers[questions[currentIndex]._id] === opt ? 'primary.main' : 'divider',
                                  borderRadius: 2,
                                  bgcolor: userAnswers[questions[currentIndex]._id] === opt ? 'primary.lighter' : 'white',
                                  '&:hover': {
                                    borderColor: 'primary.main',
                                    bgcolor: 'primary.lighter'
                                  }
                                }}
                              >
                                <FormControlLabel
                                  value={opt}
                                  control={<Radio />}
                                  label={<Typography>{opt}</Typography>}
                                  sx={{ width: '100%', m: 0 }}
                                />
                              </Paper>
                            ))}
                          </Box>
                        </RadioGroup>
                      ) : (
                        <TextField
                          fullWidth
                          multiline
                          rows={4}
                          placeholder="Write your answer"
                          variant="outlined"
                          value={userAnswers[questions[currentIndex]._id] || ''}
                          onChange={(e) => handleAnswerChange(questions[currentIndex]._id, e.target.value)}
                          sx={{ mt: 2 }}
                        />
                      )}
                    </Paper>
                  </Box>

                  <Box sx={{
                    p: 2,
                    display: 'flex',
                    justifyContent: 'space-between',
                    maxWidth: '700px',
                    margin: '0 auto'
                  }}>
                    <Button
                      variant="outlined"
                      onClick={handlePrevious}
                      disabled={currentIndex === 0 || loading}
                      startIcon={<ArrowBack />}
                      size="small"
                    >
                      Previous
                    </Button>

                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <Typography variant="body2" sx={{ mx: 2, color: 'text.secondary' }}>
                        {currentIndex + 1} / {questions.length}
                      </Typography>
                    </Box>

                    <Button
                      variant="contained"
                      color="primary"
                      onClick={currentIndex === questions.length - 1 ? handleSubmit : handleNext}
                      disabled={!userAnswers[questions[currentIndex]?._id] || loading}
                      endIcon={currentIndex === questions.length - 1 ? <Check /> : <ArrowForward />}
                      size="small"
                    >
                      {loading ? (
                        <>Processing <CircularProgress size={16} sx={{ ml: 1 }} /></>
                      ) : currentIndex === questions.length - 1 ? (
                        "Complete Exam"
                      ) : (
                        "Submit Question"
                      )}
                    </Button>
                  </Box>
                </Box>
              ) : (
                <Box sx={{ p: 5, textAlign: 'center' }}>
                  <Typography variant="h6" color="error">
                    No questions available for this exam.
                  </Typography>
                  <Button
                    variant="contained"
                    sx={{ mt: 3 }}
                    onClick={() => navigate('/dashboard')}
                  >
                    Return to Dashboard
                  </Button>
                </Box>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </Container>
  );
};

export default QuestionList;

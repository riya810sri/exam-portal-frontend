import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { apiRequest } from '../config/api'
import { EndPOINTS } from '../config/endpoints'
import withExamSecurity from '../components/withExamSecurity';
import { EnhancedExamApi } from '../api/enhancedExamApi';
import SessionConflictModal from '../components/SessionConflictModal';
import useSessionConflict from '../hooks/useSessionConflict';
import { styled } from '@mui/material/styles';

// 🔌 [TEST-SOCKET] Import test socket configuration
import { 
  initTestSocket, 
  disconnectTestSocket, 
  sendTestSecurityEvent, 
  TEST_SECURITY_EVENTS,
  isTestSocketConnected
} from '../config/testSocketConfig';

// 🔌 [EXAM-MONITOR] Import exam monitoring utilities
import examMonitor from '../utils/examMonitor';

// 🔌 [TEST-SOCKET-MANAGER] Import test socket manager for direct access
import testSocketManager from '../config/testSocketConfig';

// 🔒 [SECURITY] Import security utilities
import securityUtils from '../utils/securityUtils';

// MUI components for better UI
import {
  Box, Card, CardContent, Typography, Button, CircularProgress,
  Radio, RadioGroup, FormControlLabel, TextField, Paper, Divider,
  Stepper, Step, StepLabel, Alert, LinearProgress, Container, Grid,
  IconButton, Chip, Tooltip, Pagination
} from '@mui/material';
import {
  ArrowForward, ArrowBack, Check, Delete, Add, Timer, Help,
  FirstPage, LastPage, Refresh, SkipNext, WarningAmber, Fullscreen
} from '@mui/icons-material';

const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || '';

// Custom styled components
const ExamCard = styled(Card)(({ theme }) => ({
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  background: '#ffffff',
  boxShadow: '0 8px 32px rgba(0,0,0,0.08)',
  borderRadius: theme.spacing(2),
  overflow: 'hidden'
}));

const ExamHeader = styled(Box)(({ theme }) => ({
  background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)',
  padding: theme.spacing(2),
  color: '#fff',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  position: 'relative',
  '&::after': {
    content: '""',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '4px',
    background: 'linear-gradient(90deg, rgba(255,255,255,0.2) -10%, rgba(255,255,255,0) 50%, rgba(255,255,255,0.2) 110%)'
  }
}));

const QuestionPaper = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(3),
  background: '#ffffff',
  borderRadius: theme.spacing(2),
  border: '1px solid rgba(0,0,0,0.08)',
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  transition: 'transform 0.2s ease',
  '&:hover': {
    transform: 'translateY(-2px)'
  }
}));

const OptionButton = styled(Paper)(({ theme, selected }) => ({
  padding: theme.spacing(1.5, 2),
  marginBottom: theme.spacing(1.5),
  borderRadius: theme.spacing(1.5),
  cursor: 'pointer',
  border: '1px solid',
  borderColor: selected ? theme.palette.primary.main : 'rgba(0,0,0,0.08)',
  background: selected ? 'rgba(25,118,210,0.04)' : '#ffffff',
  transition: 'all 0.2s ease',
  '&:hover': {
    borderColor: theme.palette.primary.main,
    background: 'rgba(25,118,210,0.02)',
    transform: 'translateY(-1px)',
    boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
  }
}));

const NavigationButton = styled(Button)(({ theme }) => ({
  minWidth: '120px',
  borderRadius: theme.spacing(1.5),
  padding: theme.spacing(1, 3),
}));

// Updated styled component for question number buttons with specified background colors
const QuestionNumberButton = styled(Button)(({ theme, status, current }) => {
  let backgroundColor, textColor, hoverBackgroundColor;

  switch(status) {
    case 'answered':
      backgroundColor = '#4caf50'; // Green
      textColor = '#ffffff';
      hoverBackgroundColor = '#3d8b40'; // Darker Green
      break;
    case 'remind':
      backgroundColor = '#ffeb3b'; // Yellow
      textColor = '#212121'; // Dark text for yellow background
      hoverBackgroundColor = '#fdd835'; // Darker Yellow
      break;
    case 'skipped':
    case 'unanswered':
    default:
      backgroundColor = '#f44336'; // Red
      textColor = '#ffffff';
      hoverBackgroundColor = '#d32f2f'; // Darker Red
      break;
  }

  return {
    minWidth: '42px',
    width: '42px',
    height: '42px',
    margin: '6px',
    borderRadius: '50%',
    padding: 0,
    fontWeight: 'bold',
    fontSize: '16px',
    backgroundColor: backgroundColor,
    color: textColor,
    // Styling for the current question (border, shadow, transform)
    // without overriding the status-based background color.
    boxShadow: current ? '0 4px 12px rgba(0,0,0,0.3)' : '0 2px 5px rgba(0,0,0,0.1)',
    transform: current ? 'scale(1.1)' : 'scale(1)',
    border: current ? `2px solid ${theme.palette.common.white}` : 'none',
    transition: 'all 0.3s ease',
    '&:hover': {
      backgroundColor: hoverBackgroundColor,
      transform: current ? 'scale(1.15)' : 'scale(1.1)', // Slightly different hover scale for current
      boxShadow: current ? '0 6px 15px rgba(0,0,0,0.35)' : '0 4px 8px rgba(0,0,0,0.15)',
    }
  };
});

const QuestionList = ({ isAdmin: securityIsAdmin, activateSecurityMode, deactivateSecurityMode }) => {
  const { examId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Validate examId early - prevent API calls with undefined examId
  useEffect(() => {
    console.log('🔍 [VALIDATION] Checking examId:', examId);
    
    if (!examId || examId === 'undefined' || examId.trim() === '') {
      console.error('❌ [VALIDATION] Invalid examId detected:', examId);
      alert('Invalid exam ID. Redirecting to available exams.');
      navigate('/available-exams');
      return;
    }
    
    console.log('✅ [VALIDATION] examId is valid:', examId);
  }, [examId, navigate]);
  
  // Early return if examId is invalid to prevent hooks from running
  if (!examId || examId === 'undefined' || examId.trim() === '') {
    return (
      <Container sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress size={60} sx={{ color: '#1a237e' }} />
        <Typography variant="h6" sx={{ color: '#1a237e', fontWeight: 500, ml: 2 }}>
          Redirecting...
        </Typography>
      </Container>
    );
  }
  
  // Check if this is a new attempt by parsing URL parameters
  const queryParams = new URLSearchParams(location.search);
  const isNewAttempt = queryParams.get('newAttempt') === 'true';

  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [userAnswers, setUserAnswers] = useState({});
  const [submittedAnswers, setSubmittedAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [examCompleted, setExamCompleted] = useState(false);
  const [results, setResults] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);
  const [examTitle, setExamTitle] = useState("");
  // Track total number of questions for pagination
  const [totalQuestions, setTotalQuestions] = useState(0);
  // Track skipped questions
  const [skippedQuestions, setSkippedQuestions] = useState({});
  // Track "remind me" questions
  const [remindMeQuestions, setRemindMeQuestions] = useState({});
  // Flag to check if submission is allowed
  const [canSubmit, setCanSubmit] = useState(false);
  
  // 🔒 [FULLSCREEN-SECURITY] Track fullscreen state for question visibility
  const [isInFullscreen, setIsInFullscreen] = useState(false);
  const [questionsBlocked, setQuestionsBlocked] = useState(false);

  // 🆕 [ENHANCED] Session conflict management integration
  const {
    showConflictModal,
    conflictData,
    smartAttemptStart,
    handleContinueExistingSession,
    handleStartNewSession
  } = useSessionConflict(examId, navigate);

  // Scroll to make selected question visible
  const scrollToQuestion = useCallback((index) => {
    setTimeout(() => {
      const questionContentContainer = document.getElementById('question-content-container');
      if (questionContentContainer) {
        questionContentContainer.scrollTop = 0; // Scroll to top when question changes
      }

      // Also ensure the question number is visible in the sidebar
      const questionNumberElement = document.querySelector(`.question-number-button[data-question-idx="${index}"]`);
      if (questionNumberElement) {
        questionNumberElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 100);
  }, []);

  // Updated setCurrentIndex to also scroll to the question
  const setCurrentIndexAndScroll = useCallback((index) => {
    setCurrentIndex(index);
    scrollToQuestion(index);
    
    // 🔌 [TEST-SOCKET] Send question navigation event
    sendTestSecurityEvent(TEST_SECURITY_EVENTS.QUESTION_NAVIGATE, {
      examId,
      fromQuestionIndex: currentIndex + 1,
      toQuestionIndex: index + 1,
      totalQuestions: questions.length,
      timestamp: new Date().toISOString()
    });
  }, [scrollToQuestion, currentIndex, examId, questions.length]);

  // Handle question navigation for paginated API
  const handleQuestionNavigation = useCallback(async (targetIndex) => {
    console.log(`🎯 [NAVIGATION] Navigating to question ${targetIndex + 1}`);
    
    // If we have questions and the target index is within current questions array
    if (questions.length > 0 && targetIndex < questions.length) {
      console.log(`🎯 [NAVIGATION] Using local navigation to index ${targetIndex}`);
      setCurrentIndexAndScroll(targetIndex);
      return;
    }
    
    // For enhanced API with pagination, we need to fetch the specific question
    if (totalQuestions > 0 && targetIndex < totalQuestions) {
      try {
        console.log(`🎯 [NAVIGATION] Fetching question ${targetIndex + 1} from enhanced API`);
        setLoading(true);
        
        // Call the enhanced API to get the specific question
        const sessionId = localStorage.getItem('sessionId');
        const response = await EnhancedExamApi.getQuestion(examId, targetIndex + 1, sessionId);
        
        if (response.success && response.data && response.data.question) {
          console.log(`✅ [NAVIGATION] Successfully fetched question ${targetIndex + 1}:`, response.data.question);
          
          // Update the questions array with the new question
          const newQuestion = {
            ...response.data.question,
            type: response.data.question.type || "MCQ"
          };
          
          // Check if we already have this question in our array
          const existingIndex = questions.findIndex(q => q._id === newQuestion._id);
          
          if (existingIndex >= 0) {
            // Update existing question
            const updatedQuestions = [...questions];
            updatedQuestions[existingIndex] = newQuestion;
            setQuestions(updatedQuestions);
            setCurrentIndexAndScroll(existingIndex);
          } else {
            // Add new question to the array
            setQuestions(prevQuestions => {
              const updatedQuestions = [...prevQuestions];
              // If targetIndex is beyond current array length, add at the end
              if (targetIndex >= updatedQuestions.length) {
                updatedQuestions.push(newQuestion);
                setCurrentIndexAndScroll(updatedQuestions.length - 1);
              } else {
                // Insert at the correct position
                updatedQuestions[targetIndex] = newQuestion;
                setCurrentIndexAndScroll(targetIndex);
              }
              return updatedQuestions;
            });
          }
        } else {
          console.error('🚫 [NAVIGATION] Failed to fetch question:', response);
          alert('Failed to load question. Please try again.');
        }
      } catch (error) {
        console.error('🚫 [NAVIGATION] Error fetching question:', error);
        alert('Failed to load question. Please try again.');
      } finally {
        setLoading(false);
      }
    } else {
      // Fallback to local navigation
      console.log(`🎯 [NAVIGATION] Fallback to local navigation for index ${targetIndex}`);
      setCurrentIndexAndScroll(targetIndex);
    }
  }, [questions, totalQuestions, examId, setCurrentIndexAndScroll]);

  // Handle "Remind Me" functionality
  const handleRemindMe = useCallback(() => {
    const currentQuestionId = questions[currentIndex]._id;
    
    // Toggle the remind me status for this question
    setRemindMeQuestions(prev => {
      const updated = { ...prev };
      
      if (updated[currentQuestionId]) {
        // If already marked, unmark it
        delete updated[currentQuestionId];
      } else {
        // Mark this question to revisit later
        updated[currentQuestionId] = true;
      }
      
      return updated;
    });
    
    // Move to next question if not the last one
    if (currentIndex < questions.length - 1) {
      setCurrentIndexAndScroll(currentIndex + 1);
    }
  }, [questions, currentIndex, setCurrentIndexAndScroll]);

  // Pagination state for admin view
  const [page, setPage] = useState(1);
  const [questionsPerPage] = useState(2);

  const user = JSON.parse(localStorage.getItem("user"));
  // Use isAdmin from security wrapper if provided, otherwise fallback to user role
  const isAdmin = securityIsAdmin ?? user?.role === "admin";

  // Calculate pagination values for admin view
  const indexOfLastQuestion = page * questionsPerPage;
  const indexOfFirstQuestion = indexOfLastQuestion - questionsPerPage;
  const currentQuestions = questions.slice(indexOfFirstQuestion, indexOfLastQuestion);
  const totalPages = Math.ceil(questions.length / questionsPerPage);

  // Handle page change in admin view
  const handlePageChange = (event, value) => {
    setPage(value);
  };

  // Check if all questions have been answered
  useEffect(() => {
    if (questions.length > 0) {
      const allAnswered = questions.every(q => userAnswers[q._id]);
      setCanSubmit(allAnswered);
      
      // Log for debugging
      console.log(`Submission status: ${allAnswered ? 'Can submit' : 'Cannot submit yet'}`);
      if (!allAnswered) {
        console.log('Unanswered questions:', questions.filter(q => !userAnswers[q._id]).map(q => q._id));
      }
    }
  }, [questions, userAnswers]);

  // Get question status for color-coding
  const getQuestionStatus = useCallback((questionId) => {
    if (!questionId) return 'unanswered';
    
    if (userAnswers[questionId]) {
      return 'answered';
    } else if (remindMeQuestions[questionId]) {
      return 'remind';
    } else if (skippedQuestions[questionId]) {
      return 'skipped';
    } else {
      return 'unanswered';
    }
  }, [userAnswers, skippedQuestions, remindMeQuestions]);

  // 🆕 [ENHANCED] Session conflict handlers
  const handleContinueExistingSessionInList = useCallback(async () => {
    console.log('🔄 [ENHANCED] QuestionList: Continuing existing session');
    
    try {
      const success = await handleContinueExistingSession();
      if (success) {
        console.log('✅ [ENHANCED] Session continued successfully, fetching questions');
        // Refresh the page to load the continued session
        window.location.reload();
      }
    } catch (error) {
      console.error('❌ [ENHANCED] Error continuing session:', error);
      alert('Failed to continue existing session. Please try again.');
    }
  }, [handleContinueExistingSession]);

  const handleStartNewSessionInList = useCallback(async () => {
    console.log('🆕 [ENHANCED] QuestionList: Starting new session');
    
    try {
      const success = await handleStartNewSession();
      if (success) {
        console.log('✅ [ENHANCED] New session started successfully, fetching questions');
        // Reset all state for new attempt
        setUserAnswers({});
        setSubmittedAnswers({});
        setSkippedQuestions({});
        setRemindMeQuestions({});
        setExamCompleted(false);
        setResults(null);
        setCurrentIndex(0);
        // Refresh the page to load the new session
        window.location.reload();
      }
    } catch (error) {
      console.error('❌ [ENHANCED] Error starting new session:', error);
      alert('Failed to start new session. Please try again.');
    }
  }, [handleStartNewSession]);

  // Activate security mode when exam starts for non-admin users
  useEffect(() => {
    if (!isAdmin && examId && !examCompleted) {
      activateSecurityMode();
      // const enableFullscreen = async () => {
      //   try {
      //     console.log('🖥️ [FULLSCREEN] Attempting to enter fullscreen mode');
      //     const docElement = document.documentElement;

      //     if (docElement.requestFullscreen) {
      //       await docElement.requestFullscreen();
      //     } else if (docElement.mozRequestFullScreen) { // Firefox
      //       await docElement.mozRequestFullScreen();
      //     } else if (docElement.webkitRequestFullscreen) { // Chrome, Safari, Opera
      //       await docElement.webkitRequestFullscreen();
      //     } else if (docElement.msRequestFullscreen) { // IE/Edge
      //       await docElement.msRequestFullscreen();
      //     }

      //     console.log('🖥️ [FULLSCREEN] Successfully entered fullscreen mode');
      //   } catch (error) {
      //     console.error('🚨 [FULLSCREEN] Error enabling fullscreen mode:', error);
      //   }
      // };
      // enableFullscreen();
      // 🔌 [INTEGRATED] Use existing examMonitor for comprehensive monitoring
      console.log('🔌 [INTEGRATED] Starting comprehensive exam monitoring');
      examMonitor.startMonitoring(examId);
      
      // 🔌 [INTEGRATED] Send exam start event via testSocketManager (already connected by useExamSecurity)
      const sendExamStartEvent = () => {
        console.log('🎯 [INTEGRATED] Sending EXAM_START event via testSocketManager');
        const success = testSocketManager.sendEvent({
          type: 'EXAM_START',
          examId,
          examTitle: examTitle || 'Unknown Exam',
          isNewAttempt,
          timestamp: new Date().toISOString(),
          component: 'QuestionList'
        });
        
        if (!success) {
          console.warn('⚠️ [INTEGRATED] EXAM_START event failed to send');
          // Retry connection and send
          testSocketManager.connect();
          setTimeout(() => {
            testSocketManager.sendEvent({
              type: 'EXAM_START',
              examId,
              examTitle: examTitle || 'Unknown Exam',
              isNewAttempt,
              timestamp: new Date().toISOString(),
              component: 'QuestionList'
            });
          }, 2000);
        }
      };
      
      // Send exam start event after security mode is activated
      setTimeout(sendExamStartEvent, 1000);
    }
    
    return () => {
      if (!isAdmin) {
        // deactivateSecurityMode();
        
        // 🔌 [INTEGRATED] Stop exam monitoring
        console.log('🔌 [INTEGRATED] Stopping exam monitoring');
        examMonitor.stopMonitoring();
        
        // 🔌 [INTEGRATED] Send exam end event via testSocketManager
        if (testSocketManager.isConnected()) {
          testSocketManager.sendEvent({
            type: 'EXAM_END',
            examId,
            examTitle: examTitle || 'Unknown Exam',
            timestamp: new Date().toISOString(),
            component: 'QuestionList'
          });
        }
      }
    };
  }, [isAdmin, examId, examCompleted, activateSecurityMode, deactivateSecurityMode, examTitle, isNewAttempt]);

  // 🔒 [FULLSCREEN-SECURITY] Monitor fullscreen state for question visibility
  useEffect(() => {
    if (!isAdmin && examId && !examCompleted) {
      // Check initial fullscreen state
      const checkInitialFullscreenState = () => {
        const isCurrentlyFullscreen = !!(
          document.fullscreenElement ||
          document.webkitFullscreenElement ||
          document.mozFullScreenElement ||
          document.msFullscreenElement
        );
        
        console.log(`🔒 [FULLSCREEN-SECURITY] Initial fullscreen state: ${isCurrentlyFullscreen ? 'ACTIVE' : 'INACTIVE'}`);
        setIsInFullscreen(isCurrentlyFullscreen);
        
        // If not in fullscreen initially, block questions until fullscreen is entered
        if (!isCurrentlyFullscreen) {
          console.log('🚫 [FULLSCREEN-SECURITY] Not in fullscreen initially - blocking questions');
          setQuestionsBlocked(true);
        } else {
          console.log('✅ [FULLSCREEN-SECURITY] In fullscreen initially - allowing questions');
          setQuestionsBlocked(false);
        }
      };
      
      // Check initial state
      checkInitialFullscreenState();
      
      // Add fullscreen change listeners
      const handleFullscreenChangeEvent = () => {
        const isCurrentlyFullscreen = !!(
          document.fullscreenElement ||
          document.webkitFullscreenElement ||
          document.mozFullScreenElement ||
          document.msFullscreenElement
        );
        
        console.log(`🔒 [FULLSCREEN-SECURITY] Fullscreen state changed: ${isCurrentlyFullscreen ? 'ENTERED' : 'EXITED'}`);
        
        setIsInFullscreen(isCurrentlyFullscreen);
        
        if (!isCurrentlyFullscreen) {
          // User exited fullscreen - hide questions
          console.log('🚫 [FULLSCREEN-SECURITY] Fullscreen exited - blocking questions');
          setQuestionsBlocked(true);
        } else {
          // User entered fullscreen - show questions
          console.log('✅ [FULLSCREEN-SECURITY] Fullscreen entered - unblocking questions');
          setQuestionsBlocked(false);
        }
      };
      
      // Add event listeners for all browsers
      document.addEventListener('fullscreenchange', handleFullscreenChangeEvent);
      document.addEventListener('webkitfullscreenchange', handleFullscreenChangeEvent);
      document.addEventListener('mozfullscreenchange', handleFullscreenChangeEvent);
      document.addEventListener('MSFullscreenChange', handleFullscreenChangeEvent);
      
      return () => {
        // Remove event listeners
        document.removeEventListener('fullscreenchange', handleFullscreenChangeEvent);
        document.removeEventListener('webkitfullscreenchange', handleFullscreenChangeEvent);
        document.removeEventListener('mozfullscreenchange', handleFullscreenChangeEvent);
        document.removeEventListener('MSFullscreenChange', handleFullscreenChangeEvent);
      };
    }
  }, [isAdmin, examId, examCompleted]);

  // 🔒 [FULLSCREEN-SECURITY] Monitor fullscreen state for question visibility
  useEffect(() => {
    if (!isAdmin && examId && !examCompleted) {
      // Check initial fullscreen state
      const checkInitialFullscreenState = () => {
        const isCurrentlyFullscreen = !!(
          document.fullscreenElement ||
          document.webkitFullscreenElement ||
          document.mozFullScreenElement ||
          document.msFullscreenElement
        );
        
        console.log(`🔒 [FULLSCREEN-SECURITY] Initial fullscreen state: ${isCurrentlyFullscreen ? 'FULLSCREEN' : 'NOT FULLSCREEN'}`);
        setIsInFullscreen(isCurrentlyFullscreen);
        
        // If not in fullscreen initially, block questions immediately
        if (!isCurrentlyFullscreen) {
          console.log('🚫 [FULLSCREEN-SECURITY] Not in fullscreen initially - blocking questions');
          setQuestionsBlocked(true);
        } else {
          console.log('✅ [FULLSCREEN-SECURITY] In fullscreen initially - allowing questions');
          setQuestionsBlocked(false);
        }
      };
      
      // Check initial state after a short delay to ensure security mode is activated
      setTimeout(checkInitialFullscreenState, 1500);
      
      // Monitor fullscreen state changes
      document.addEventListener('fullscreenchange', checkInitialFullscreenState);
      document.addEventListener('webkitfullscreenchange', checkInitialFullscreenState);
      document.addEventListener('mozfullscreenchange', checkInitialFullscreenState);
      document.addEventListener('MSFullscreenChange', checkInitialFullscreenState);
      
      return () => {
        document.removeEventListener('fullscreenchange', checkInitialFullscreenState);
        document.removeEventListener('webkitfullscreenchange', checkInitialFullscreenState);
        document.removeEventListener('mozfullscreenchange', checkInitialFullscreenState);
        document.removeEventListener('MSFullscreenChange', checkInitialFullscreenState);
      };
    }
  }, [isAdmin, examId, examCompleted]);

  // 🆕 [ENHANCED] Enhanced startExamSession with conflict detection
  const startExamSession = useCallback(async () => {
    try {
      const sessionId = localStorage.getItem('sessionId');
      if (!sessionId) {
        alert("You must be logged in to start the exam");
        return;
      }
      
      console.log('🔄 [ENHANCED] Starting exam session with smart conflict detection');
      
      // 🎯 [ENHANCED] Use smart attempt start for session initialization
      const result = await smartAttemptStart();
      
      if (result && result.success && result.data) {
        console.log("✅ [ENHANCED] Exam session started successfully:", result.data);
        
        // Store exam session information in localStorage
        const examSessionKey = `examSession_${examId}`;
        localStorage.setItem(examSessionKey, JSON.stringify({
          active: true,
          startTime: new Date().toISOString(),
          examId,
          isNewAttempt
        }));
        
        // If the response includes exam duration, set it
        if (result.data.duration) {
          setTimeLeft(result.data.duration * 60); // Convert to seconds
        }
      } else if (result && result.conflict) {
        console.log('⚠️ [ENHANCED] Session conflict detected during initialization, modal will be shown');
        // Conflict modal will be shown automatically by the hook
      } else {
        console.log('❌ [ENHANCED] Session initialization failed or was cancelled');
        
        // Fallback to direct API call if smart attempt fails
        try {
          console.log('🔄 [FALLBACK] Attempting direct exam attend API call');
          const attendResponse = await apiRequest(
            EndPOINTS.examAttend(examId),
            { isNewAttempt },
            {
              headers: {
                'Authorization': sessionId,
                'Content-Type': 'application/json'
              }
            }
          );
          
          if (attendResponse) {
            console.log('✅ [FALLBACK] Direct exam attend successful:', attendResponse);
            
            // Store exam session information in localStorage
            const examSessionKey = `examSession_${examId}`;
            localStorage.setItem(examSessionKey, JSON.stringify({
              active: true,
              startTime: new Date().toISOString(),
              examId,
              isNewAttempt
            }));
            
            // If the response includes exam duration, set it
            if (attendResponse.duration) {
              setTimeLeft(attendResponse.duration * 60); // Convert to seconds
            }
          }
        } catch (fallbackError) {
          console.error('❌ [FALLBACK] Direct exam attend failed:', fallbackError);
        }
      }
    } catch (error) {
      console.error("❌ [ENHANCED] Error starting exam session:", error);
      
      // Fallback to direct API call if there's an error
      try {
        console.log('🔄 [FALLBACK] Attempting direct exam attend API call after error');
        const sessionId = localStorage.getItem('sessionId');
        if (!sessionId) return;
        
        const attendResponse = await apiRequest(
          EndPOINTS.examAttend(examId),
          { isNewAttempt },
          {
            headers: {
              'Authorization': sessionId,
              'Content-Type': 'application/json'
            }
          }
        );
        const enableFullscreen = async () => {
          try {
            console.log('🖥️ [FULLSCREEN] Attempting to enter fullscreen mode');
            const docElement = document.documentElement;

            if (docElement.requestFullscreen) {
              await docElement.requestFullscreen();
            } else if (docElement.mozRequestFullScreen) { // Firefox
              await docElement.mozRequestFullScreen();
            } else if (docElement.webkitRequestFullscreen) { // Chrome, Safari, Opera
              await docElement.webkitRequestFullscreen();
            } else if (docElement.msRequestFullscreen) { // IE/Edge
              await docElement.msRequestFullscreen();
            }

            console.log('🖥️ [FULLSCREEN] Successfully entered fullscreen mode');
          } catch (error) {
            console.error('🚨 [FULLSCREEN] Error enabling fullscreen mode:', error);
          }
        };
        enableFullscreen();
        if (attendResponse) {
          console.log('✅ [FALLBACK] Direct exam attend successful after error:', attendResponse);
          
          // Store exam session information in localStorage
          const examSessionKey = `examSession_${examId}`;
          localStorage.setItem(examSessionKey, JSON.stringify({
            active: true,
            startTime: new Date().toISOString(),
            examId,
            isNewAttempt
          }));
        }
      } catch (fallbackError) {
        console.error('❌ [FALLBACK] Direct exam attend failed after error:', fallbackError);
        alert("Failed to start exam session. Please try again.");
      }
    }
  }, [examId, isNewAttempt, smartAttemptStart]);

  // 🆕 [ENHANCED] Enhanced fetchQuestions with session conflict detection
  const fetchQuestions = useCallback(async () => {
    try {
      setLoading(true);
      console.log('🔄 [ENHANCED] Fetching questions with smart session management for exam ID:', examId);

      const sessionId = localStorage.getItem('sessionId');
      if (!sessionId) {
        console.error("No authentication token found");
        alert("Authentication required. Please log in again.");
        navigate('/login');
        return;
      }

      // First try to get all questions at once using the standard endpoint
      try {
        console.log('🔄 [STANDARD] Attempting to fetch all questions at once');
        const standardResponse = await apiRequest(
          EndPOINTS.examQuestions(examId),
          null,
          {
            headers: {
              'Authorization': sessionId,
              'Content-Type': 'application/json'
            }
          }
        );
        
        console.log('📊 [STANDARD] Standard endpoint response:', standardResponse);
        
        if (standardResponse) {
          // Process questions from standard endpoint
          let allQuestions = [];
          
          if (standardResponse.sections && standardResponse.sections.mcqs) {
            allQuestions = standardResponse.sections.mcqs.filter(q => 
              q.type === "MCQ" ? Array.isArray(q.options) && q.options.length > 0 : true
            );
          } else if (Array.isArray(standardResponse.questions)) {
            allQuestions = standardResponse.questions.filter(q => 
              q.type === "MCQ" ? Array.isArray(q.options) && q.options.length > 0 : true
            );
          } else if (Array.isArray(standardResponse)) {
            allQuestions = standardResponse.filter(q => 
              q.type === "MCQ" ? Array.isArray(q.options) && q.options.length > 0 : true
            );
          }
          const enableFullscreen = async () => {
            try {
              console.log('🖥️ [FULLSCREEN] Attempting to enter fullscreen mode');
              const docElement = document.documentElement;

              if (docElement.requestFullscreen) {
                await docElement.requestFullscreen();
              } else if (docElement.mozRequestFullScreen) { // Firefox
                await docElement.mozRequestFullScreen();
              } else if (docElement.webkitRequestFullscreen) { // Chrome, Safari, Opera
                await docElement.webkitRequestFullscreen();
              } else if (docElement.msRequestFullscreen) { // IE/Edge
                await docElement.msRequestFullscreen();
              }

              console.log('🖥️ [FULLSCREEN] Successfully entered fullscreen mode');
            } catch (error) {
              console.error('🚨 [FULLSCREEN] Error enabling fullscreen mode:', error);
            }
          };
          enableFullscreen();
          if (allQuestions.length > 0) {
            console.log(`✅ [STANDARD] Successfully loaded ${allQuestions.length} questions`);
            setQuestions(allQuestions);
            
            // Set exam title if available
            if (standardResponse.title) {
              setExamTitle(standardResponse.title);
            }
            
            // Set exam duration if available
            if (standardResponse.duration && !isAdmin) {
              setTimeLeft(standardResponse.duration * 60);
            }
            
            return;
          }
        }
      } catch (standardError) {
        console.error('❌ [STANDARD] Error fetching from standard endpoint:', standardError);
        // Continue with enhanced API if standard endpoint fails
      }

      // If standard endpoint failed or returned no questions, try enhanced API
      let response;
      
      // 🎯 [ENHANCED] Use enhanced API based on attempt type
      if (isNewAttempt) {
        console.log('🆕 [ENHANCED] Starting new attempt with conflict detection');
        response = await EnhancedExamApi.smartAttemptStart(examId);
      } else {
        console.log('🔄 [ENHANCED] Continuing existing session with conflict detection');
        response = await EnhancedExamApi.continueExistingSession(examId);
      }

      console.log('✅ [ENHANCED] Enhanced API response:', response);

      if (!response) {
        throw new Error('No response from enhanced exam API');
      }

      // 🔀 [ENHANCED] Handle session conflicts (409 responses)
      if (response.conflict && response.type === 'SESSION_CONFLICT') {
        console.log('⚠️ [ENHANCED] Session conflict detected, modal will be shown by hook');
        return; // Stop execution, let the conflict modal handle this
      }

      // 🚫 [ENHANCED] Handle maximum attempts reached
      if (response.type === 'MAX_ATTEMPTS_REACHED') {
        console.log('🚫 [ENHANCED] Maximum attempts reached');
        alert('Maximum attempts for this exam have been reached.');
        navigate('/available-exams');
        return;
      }

      // 🔐 [ENHANCED] Handle authentication errors
      if (response.type === 'AUTHENTICATION_REQUIRED') {
        console.log('🔐 [ENHANCED] Authentication required');
        alert('Authentication expired. Please log in again.');
        navigate('/login');
        return;
      }

      // ❌ [ENHANCED] Handle exam not found
      if (response.type === 'EXAM_NOT_FOUND') {
        console.log('❌ [ENHANCED] Exam not found');
        alert('Exam not found or no longer available.');
        navigate('/available-exams');
        return;
      }

      // ✅ [ENHANCED] Handle successful response
      if (response.success && response.data) {
        const data = response.data;
        console.log("📊 [ENHANCED] Processing exam data:", data);

        // 🆕 [FIX] Handle single-question pagination format from enhanced API
        if (data.question && data.question.options && Array.isArray(data.question.options)) {
          console.log("🎯 [ENHANCED] Found single question with pagination format:", data.question);
          
          // Set exam title from enhanced API response
          if (data.examTitle) {
            setExamTitle(data.examTitle);
          }
          
          // Store pagination info for future navigation
          if (data.currentPage && data.totalQuestions) {
            console.log(`📄 [ENHANCED] Pagination info - Page ${data.currentPage} of ${data.totalPages}, Total questions: ${data.totalQuestions}`);
            setTotalQuestions(data.totalQuestions);
            
            // Since we know the total number of questions, fetch all of them
            const allQuestions = [];
            
            // Add the first question we already have
            allQuestions.push({
              ...data.question,
              type: data.question.type || "MCQ"
            });
            
            // Fetch all remaining questions
            for (let i = 1; i <= data.totalQuestions; i++) {
              if (i !== data.currentPage) { // Skip the one we already have
                try {
                  console.log(`🔄 [ENHANCED] Fetching question ${i} of ${data.totalQuestions}`);
                  const questionResponse = await EnhancedExamApi.getQuestion(examId, i, sessionId);
                  
                  if (questionResponse.success && questionResponse.data && questionResponse.data.question) {
                    allQuestions.push({
                      ...questionResponse.data.question,
                      type: questionResponse.data.question.type || "MCQ"
                    });
                  }
                  
                  // Small delay to prevent overwhelming the server
                  await new Promise(resolve => setTimeout(resolve, 200));
                } catch (error) {
                  console.error(`❌ [ENHANCED] Error fetching question ${i}:`, error);
                }
              }
            }
            
            // Sort questions by their page number if available
            allQuestions.sort((a, b) => {
              const pageA = a.pageNumber || a.page || 0;
              const pageB = b.pageNumber || b.page || 0;
              return pageA - pageB;
            });
            
            console.log(`✅ [ENHANCED] Successfully loaded ${allQuestions.length} questions`);
            setQuestions(allQuestions);
          } else {
            // If we don't have pagination info, just add this single question
            setQuestions([{
              ...data.question,
              type: data.question.type || "MCQ"
            }]);
          }
          
          return;
        }

        // Set exam title if available
        if (data.title) {
          setExamTitle(data.title);
        }

        // Set exam duration if available (and not admin)
        if (data.duration && !isAdmin) {
          setTimeLeft(data.duration * 60); // Convert to seconds
        }
        
        // 📚 [ENHANCED] Process questions with improved structure detection
        if (data.sections && data.sections.mcqs && Array.isArray(data.sections.mcqs)) {
          console.log("Found questions in sections.mcqs:", data.sections.mcqs.length);
          // Validate that questions have proper structure with options
          const validQuestions = data.sections.mcqs.filter(q => q.type === "MCQ" ? Array.isArray(q.options) && q.options.length > 0 : true);
          if (validQuestions.length > 0) {
            setQuestions(validQuestions);
            return;
          }
        }

        // Fall back to other possible structures
        if (data && Array.isArray(data.questions)) {
          const validQuestions = data.questions.filter(q => q.type === "MCQ" ? Array.isArray(q.options) && q.options.length > 0 : true);
          if (validQuestions.length > 0) {
            setQuestions(validQuestions);
            return;
          }
        } else if (Array.isArray(data)) {
          const validQuestions = data.filter(q => q.type === "MCQ" ? Array.isArray(q.options) && q.options.length > 0 : true);
          if (validQuestions.length > 0) {
            setQuestions(validQuestions);
            return;
          }
        } else if (data && typeof data === 'object') {
          if (data.questions) {
            const questionsArray = Array.isArray(data.questions) ? data.questions : [data.questions];
            const validQuestions = questionsArray.filter(q => q.type === "MCQ" ? Array.isArray(q.options) && q.options.length > 0 : true);
            if (validQuestions.length > 0) {
              setQuestions(validQuestions);
              return;
            }
          } else {
            // Try to extract questions from exam object
            const possibleQuestions = [];
            for (const key in data) {
              if (key.includes('question') || (Array.isArray(data[key]) &&
                data[key].length > 0 && data[key][0].type)) {
                possibleQuestions.push(...(Array.isArray(data[key]) ? data[key] : [data[key]]));
              }
            }
            const validQuestions = possibleQuestions.filter(q => q.type === "MCQ" ? Array.isArray(q.options) && q.options.length > 0 : true);
            if (validQuestions.length > 0) {
              setQuestions(validQuestions);
              return;
            }
          }
        }
        
        // 🔄 [FALLBACK] If enhanced API didn't return proper questions structure, fallback to original examQuestions endpoint
        console.warn("⚠️ [ENHANCED] Enhanced API didn't return proper questions structure, falling back to original endpoint");
        
        try {
          console.log('🔄 [FALLBACK] Attempting to fetch from original examQuestions endpoint');
          
          const fallbackResponse = await apiRequest(
            EndPOINTS.examQuestions(examId),
            null,
            {
              headers: {
                'Authorization': sessionId,
                'Content-Type': 'application/json'
              }
            }
          );
          
          console.log('📊 [FALLBACK] Original endpoint response:', fallbackResponse);
          
          if (fallbackResponse && fallbackResponse.sections && fallbackResponse.sections.mcqs) {
            const validQuestions = fallbackResponse.sections.mcqs.filter(q => 
              q.type === "MCQ" ? Array.isArray(q.options) && q.options.length > 0 : true
            );
            
            if (validQuestions.length > 0) {
              console.log(`✅ [FALLBACK] Successfully loaded ${validQuestions.length} questions from original endpoint`);
              setQuestions(validQuestions);
              
              if (fallbackResponse.title) {
                setExamTitle(fallbackResponse.title);
              }
              
              return;
            }
          }
          
          console.error('❌ [FALLBACK] Original endpoint also didn\'t return valid questions');
          
        } catch (fallbackError) {
          console.error('❌ [FALLBACK] Error with original endpoint:', fallbackError);
        }
        
      } else {
        throw new Error('Invalid response from enhanced exam API');
      }

    } catch (error) {
      console.error("❌ [ENHANCED] Error fetching questions:", error);
      
      // 🔍 [ENHANCED] Enhanced error handling
      if (error.status === 409) {
        // Session conflict - should be handled by the enhanced API
        console.log('⚠️ [ENHANCED] Session conflict should be handled by enhanced API');
        return;
      } else if (error.status === 403) {
        alert('Access denied. You may have reached the maximum attempts or the exam is no longer available.');
        navigate('/available-exams');
      } else if (error.status === 404) {
        alert('Exam not found or no longer available.');
        navigate('/available-exams');
      } else if (error.status === 401) {
        alert("Authentication expired or invalid. Please log in again.");
        navigate('/login');
      } else {
        alert("Failed to fetch questions. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, [examId, navigate, isAdmin, isNewAttempt]);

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
    
    // Fetch questions once on component mount
    fetchQuestions();
    const enableFullscreen = async () => {
      try {
        console.log('🖥️ [FULLSCREEN] Attempting to enter fullscreen mode');
        const docElement = document.documentElement;

        if (docElement.requestFullscreen) {
          await docElement.requestFullscreen();
        } else if (docElement.mozRequestFullScreen) { // Firefox
          await docElement.mozRequestFullScreen();
        } else if (docElement.webkitRequestFullscreen) { // Chrome, Safari, Opera
          await docElement.webkitRequestFullscreen();
        } else if (docElement.msRequestFullscreen) { // IE/Edge
          await docElement.msRequestFullscreen();
        }

        console.log('🖥️ [FULLSCREEN] Successfully entered fullscreen mode');
      } catch (error) {
        console.error('🚨 [FULLSCREEN] Error enabling fullscreen mode:', error);
      }
    };
    enableFullscreen();
    // If this is a new attempt, make sure we reset any previous answers
    if (isNewAttempt) {
      setUserAnswers({});
      setSubmittedAnswers({});
      setSkippedQuestions({});
      setRemindMeQuestions({});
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

  // Immediately update the user answers
  const handleAnswerChange = (questionId, answer) => {
    // Immediately update the user answers
    setUserAnswers(prev => ({
      ...prev,
      [questionId]: answer,
    }));
    
    // 🔌 [TEST-SOCKET] Send answer change event
    sendTestSecurityEvent(TEST_SECURITY_EVENTS.ANSWER_SUBMIT, {
      examId,
      questionId,
      answer,
      currentQuestionIndex: currentIndex + 1,
      timestamp: new Date().toISOString()
    });
    
    // If this question was previously skipped, remove it from skipped list
    if (skippedQuestions[questionId]) {
      setSkippedQuestions(prev => {
        const updated = { ...prev };
        delete updated[questionId];
        return updated;
      });
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndexAndScroll(currentIndex - 1);
    }
  };

  // Handle skip question
  const handleSkip = () => {
    const currentQuestionId = questions[currentIndex]._id;
    
    // Mark the current question as skipped
    setSkippedQuestions(prev => ({
      ...prev,
      [currentQuestionId]: true
    }));
    
    // Move to the next question if not the last one
    if (currentIndex < questions.length - 1) {
      setCurrentIndexAndScroll(currentIndex + 1);
    }
  };

  // Handle next question navigation with answer submission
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
        setCurrentIndexAndScroll(currentIndex + 1);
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
  
  // Function to submit a single answer
  const submitAnswer = async (questionId, answer) => {
    try {
      const sessionId = localStorage.getItem('sessionId');
      
      if (!sessionId) {
        console.error("No session ID found for answer submission");
        alert("Authentication required. Please log in again.");
        return false;
      }
      
      // First ensure there is an active exam session
      try {
        console.log("Ensuring active exam session before submitting answer");
        // Check if we need to initialize the session first
        const examSessionKey = `examSession_${examId}`;
        const hasActiveSession = localStorage.getItem(examSessionKey);
        
        if (!hasActiveSession) {
          console.log("No active session found, initializing session first");
          // Initialize the session by calling the attend endpoint
          const attendResponse = await apiRequest(
            EndPOINTS.examAttend(examId),
            { isNewAttempt },
            {
              headers: {
                'Authorization': sessionId,
                'Content-Type': 'application/json'
              }
            }
          );
          
          console.log("Session initialization response:", attendResponse);
          
          // Store session info in localStorage
          if (attendResponse) {
            localStorage.setItem(examSessionKey, JSON.stringify({
              active: true,
              startTime: new Date().toISOString(),
              examId
            }));
          }
        }
      } catch (sessionError) {
        console.error("Error ensuring active session:", sessionError);
        // Continue anyway, the submit might still work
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
      
      if (error.response?.data?.message?.includes("No active exam session found")) {
        // Try to recover by initializing the session and retrying
        try {
          console.log("Attempting to recover from 'No active session' error");
          
          const sessionId = localStorage.getItem('sessionId');
          if (!sessionId) return false;
          
          // Initialize the session
          await apiRequest(
            EndPOINTS.examAttend(examId),
            { isNewAttempt },
            {
              headers: {
                'Authorization': sessionId,
                'Content-Type': 'application/json'
              }
            }
          );
          
          // Retry the answer submission
          const retryResponse = await apiRequest(
            EndPOINTS.answerSubmit(examId),
            {
              questionId,
              selectedAnswer: answer,
              isNewAttempt: isNewAttempt
            },
            {
              headers: {
                'Authorization': sessionId,
                'Content-Type': 'application/json'
              }
            }
          );
          
          console.log(`Retry answer submission successful for question ${questionId}:`, retryResponse);
          
          // Mark this answer as submitted
          setSubmittedAnswers(prev => ({
            ...prev,
            [questionId]: true
          }));
          
          return true;
        } catch (retryError) {
          console.error("Recovery attempt failed:", retryError);
          alert("Failed to submit answer. The exam session may have expired. Please refresh the page and try again.");
          return false;
        }
      }
      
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

  const handleSubmit = useCallback(async () => {
    try {
      // Check if all questions are answered
      const allAnswered = questions.every(q => userAnswers[q._id]);
      
      if (!allAnswered) {
        // Calculate unanswered questions
        const unanswered = questions.filter(q => !userAnswers[q._id]).length;
        alert(`You have ${unanswered} unanswered questions. Please answer all questions before submitting.`);
        return;
      }
      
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

  // 🔒 [FULLSCREEN-SECURITY] Function to request fullscreen mode
  const requestFullscreen = useCallback(async () => {
    try {
      console.log('🔒 [FULLSCREEN-SECURITY] Attempting to enter fullscreen mode');
      const element = document.documentElement;
      
      if (element.requestFullscreen) {
        await element.requestFullscreen();
      } else if (element.mozRequestFullScreen) { // Firefox
        await element.mozRequestFullScreen();
      } else if (element.webkitRequestFullscreen) { // Chrome, Safari, Opera
        await element.webkitRequestFullscreen();
      } else if (element.msRequestFullscreen) { // IE/Edge
        await element.msRequestFullscreen();
      } else {
        console.error('🚫 [FULLSCREEN-SECURITY] Fullscreen API not supported');
        alert('Fullscreen mode is required but not supported by your browser.');
        return;
      }
      
      console.log('✅ [FULLSCREEN-SECURITY] Fullscreen request initiated');
    } catch (error) {
      console.error('🚫 [FULLSCREEN-SECURITY] Error requesting fullscreen:', error);
      alert('Failed to enter fullscreen mode. Please try again or use F11.');
    }
  }, []);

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

  const violationRef = useRef(0);
  const MAX_VIOLATIONS = 3;

  // Add security violation handler
  const handleSecurityViolation = useCallback(() => {
    violationRef.current += 1;
    
    // 🔌 [TEST-SOCKET] Send security violation event to test server
    sendTestSecurityEvent(TEST_SECURITY_EVENTS.SECURITY_VIOLATION, {
      violationCount: violationRef.current,
      maxViolations: MAX_VIOLATIONS,
      examId,
      currentQuestionIndex: currentIndex + 1,
      totalQuestions: questions.length
    });
    
    if (violationRef.current > MAX_VIOLATIONS) {
      // Clear localStorage questions and exam data
      console.log('[SECURITY VIOLATION] Clearing localStorage due to excessive violations');
      
      // 🔌 [TEST-SOCKET] Send max violations reached event
      sendTestSecurityEvent(TEST_SECURITY_EVENTS.MAX_VIOLATIONS_REACHED, {
        violationCount: violationRef.current,
        examId,
        autoSubmitTriggered: true
      });
      
      // Clear exam-related data from localStorage
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (
          key.includes('exam') || 
          key.includes('question') || 
          key.includes('answer') || 
          key.includes('violation') ||
          key.startsWith(`exam_${examId}`) ||
          key.startsWith(`questions_${examId}`)
        )) {
          keysToRemove.push(key);
        }
      }
      
      // Remove identified keys
      keysToRemove.forEach(key => {
        try {
          localStorage.removeItem(key);
          console.log(`[SECURITY VIOLATION] Removed localStorage key: ${key}`);
        } catch (error) {
          console.error(`[SECURITY VIOLATION] Error removing key ${key}:`, error);
        }
      });
      
      // Also clear any exam session data
      try {
        localStorage.removeItem(`examSession_${examId}`);
        localStorage.removeItem(`userAnswers_${examId}`);
        localStorage.removeItem(`examStartTime_${examId}`);
        localStorage.removeItem(`examTimeLeft_${examId}`);
      } catch (error) {
        console.error('[SECURITY VIOLATION] Error clearing exam session data:', error);
      }
      
      // 🔌 [TEST-SOCKET] Send exam auto-submit event
      sendTestSecurityEvent(TEST_SECURITY_EVENTS.EXAM_AUTO_SUBMIT, {
        reason: 'excessive_security_violations',
        violationCount: violationRef.current,
        examId
      });
      
      // Auto submit exam immediately after exceeding max violations
      handleSubmit();
      alert("Due to excessive security violations, your exam has been automatically submitted and exam data has been cleared.");
      
      // Redirect to dashboard after a short delay
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
    } else if (violationRef.current === MAX_VIOLATIONS) {
      alert("Final warning! Next violation will result in automatic exam submission and data clearing.");
    } else {
      alert(`Security violation detected! Warning ${violationRef.current}/${MAX_VIOLATIONS}`);
    }
  }, [handleSubmit, examId, currentIndex, questions.length]);

  // Add security violation listener
  useEffect(() => {
    if (!isAdmin && !examCompleted) {
      const handleCopy = (e) => {
        e.preventDefault();
        // 🔌 [INTEGRATED] Send security event via securityUtils (includes test socket)
        securityUtils.reportSecurityEvent(examId, 'COPY_ATTEMPT', {
          currentQuestionIndex: currentIndex + 1,
          timestamp: new Date().toISOString()
        });
        handleSecurityViolation();
      };

      const handlePaste = (e) => {
        e.preventDefault();
        // 🔌 [INTEGRATED] Send security event via securityUtils (includes test socket)
        securityUtils.reportSecurityEvent(examId, 'PASTE_ATTEMPT', {
          currentQuestionIndex: currentIndex + 1,
          timestamp: new Date().toISOString()
        });
        handleSecurityViolation();
      };

      const handleCut = (e) => {
        e.preventDefault();
        // 🔌 [INTEGRATED] Send security event via securityUtils (includes test socket)
        securityUtils.reportSecurityEvent(examId, 'CUT_ATTEMPT', {
          currentQuestionIndex: currentIndex + 1,
          timestamp: new Date().toISOString()
        });
        handleSecurityViolation();
      };

      const handleFullscreenChange = () => {
        const isCurrentlyFullscreen = !!(
          document.fullscreenElement ||
          document.webkitFullscreenElement ||
          document.mozFullScreenElement ||
          document.msFullscreenElement
        );
        
        console.log(`🔒 [FULLSCREEN-SECURITY] Fullscreen state changed: ${isCurrentlyFullscreen ? 'ENTERED' : 'EXITED'}`);
        
        // Update fullscreen state
        setIsInFullscreen(isCurrentlyFullscreen);
        
        if (!isCurrentlyFullscreen) {
          // User exited fullscreen - hide questions
          console.log('🚫 [FULLSCREEN-SECURITY] Fullscreen exited - blocking questions');
          setQuestionsBlocked(true);
          
          // 🔌 [INTEGRATED] Send security event via securityUtils (includes test socket)
          securityUtils.reportSecurityEvent(examId, 'FULLSCREEN_EXIT', {
            currentQuestionIndex: currentIndex + 1,
            timestamp: new Date().toISOString()
          });
          handleSecurityViolation();
        } else {
          // User entered fullscreen - show questions
          console.log('✅ [FULLSCREEN-SECURITY] Fullscreen entered - unblocking questions');
          setQuestionsBlocked(false);
          
          // 🔌 [INTEGRATED] Send security event via securityUtils (includes test socket)
          securityUtils.reportSecurityEvent(examId, 'FULLSCREEN_ENTER', {
            currentQuestionIndex: currentIndex + 1,
            timestamp: new Date().toISOString()
          });
        }
      };

      const handleVisibilityChange = () => {
        if (document.hidden) {
          // 🔌 [INTEGRATED] Send security event via securityUtils (includes test socket)
          securityUtils.reportSecurityEvent(examId, 'TAB_SWITCH', {
            currentQuestionIndex: currentIndex + 1,
            hidden: true,
            timestamp: new Date().toISOString()
          });
          handleSecurityViolation();
        } else {
          // 🔌 [INTEGRATED] Send security event via securityUtils (includes test socket)
          securityUtils.reportSecurityEvent(examId, 'VISIBILITY_CHANGE', {
            currentQuestionIndex: currentIndex + 1,
            hidden: false,
            timestamp: new Date().toISOString()
          });
        }
      };

      const handleWindowBlur = () => {
        // 🔌 [INTEGRATED] Send security event via securityUtils (includes test socket)
        securityUtils.reportSecurityEvent(examId, 'WINDOW_BLUR', {
          currentQuestionIndex: currentIndex + 1,
          timestamp: new Date().toISOString()
        });
        handleSecurityViolation();
      };

      const handleContextMenu = (e) => {
        e.preventDefault();
        // 🔌 [INTEGRATED] Send security event via securityUtils (includes test socket)
        securityUtils.reportSecurityEvent(examId, 'CONTEXT_MENU_ATTEMPT', {
          examId,
          currentQuestionIndex: currentIndex + 1,
          timestamp: new Date().toISOString()
        });
        handleSecurityViolation();
      };

      const handleKeyDown = (e) => {
        // Detect various key combinations
        if (e.key === 'PrintScreen' || e.key === 'F12') {
          e.preventDefault();
          const eventType = e.key === 'PrintScreen' ? 
            TEST_SECURITY_EVENTS.PRINT_SCREEN_ATTEMPT : 
            TEST_SECURITY_EVENTS.F12_ATTEMPT;
          
          // 🔌 [TEST-SOCKET] Send key press event
          sendTestSecurityEvent(eventType, {
            examId,
            currentQuestionIndex: currentIndex + 1,
            key: e.key,
            timestamp: new Date().toISOString()
          });
          handleSecurityViolation();
        }

        // Detect Alt+Tab
        if (e.altKey && e.key === 'Tab') {
          e.preventDefault();
          // 🔌 [TEST-SOCKET] Send alt+tab attempt event
          sendTestSecurityEvent(TEST_SECURITY_EVENTS.ALT_TAB_ATTEMPT, {
            examId,
            currentQuestionIndex: currentIndex + 1,
            timestamp: new Date().toISOString()
          });
          handleSecurityViolation();
        }

        // Detect Ctrl+Shift+I (Developer Tools)
        if (e.ctrlKey && e.shiftKey && e.key === 'I') {
          e.preventDefault();
          // 🔌 [TEST-SOCKET] Send dev tools attempt event
          sendTestSecurityEvent(TEST_SECURITY_EVENTS.CTRL_SHIFT_I_ATTEMPT, {
            examId,
            currentQuestionIndex: currentIndex + 1,
            timestamp: new Date().toISOString()
          });
          handleSecurityViolation();
        }

        // Detect Ctrl+A (Select All)
        if (e.ctrlKey && e.key === 'a') {
          e.preventDefault();
          // 🔌 [TEST-SOCKET] Send select all attempt event
          sendTestSecurityEvent(TEST_SECURITY_EVENTS.SELECT_ALL_ATTEMPT, {
            examId,
            currentQuestionIndex: currentIndex + 1,
            timestamp: new Date().toISOString()
          });
          handleSecurityViolation();
        }
      };

      // Add all event listeners
      document.addEventListener('copy', handleCopy);
      document.addEventListener('paste', handlePaste);
      document.addEventListener('cut', handleCut);
      document.addEventListener('fullscreenchange', handleFullscreenChange);
      document.addEventListener('visibilitychange', handleVisibilityChange);
      document.addEventListener('contextmenu', handleContextMenu);
      document.addEventListener('keydown', handleKeyDown);
      window.addEventListener('blur', handleWindowBlur);

      return () => {
        // Clean up all event listeners
        document.removeEventListener('copy', handleCopy);
        document.removeEventListener('paste', handlePaste);
        document.removeEventListener('cut', handleCut);
        document.removeEventListener('fullscreenchange', handleFullscreenChange);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        document.removeEventListener('contextmenu', handleContextMenu);
        document.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('blur', handleWindowBlur);
      };
    }
  }, [isAdmin, examCompleted, handleSecurityViolation, examId, currentIndex]);

  // Synchronized scrolling between question numbers and content
  useEffect(() => {
    if (!isAdmin && !examCompleted && questions.length > 0) {
      const questionNumbersContainer = document.getElementById('question-number-container');
      const questionContentContainer = document.getElementById('question-content-container');
      
      if (!questionNumbersContainer || !questionContentContainer) return;
      
      // Function to sync scrolling from questions content to numbers
      const handleContentScroll = () => {
        // Calculate relative scroll position (0-1)
        const contentScrollPos = questionContentContainer.scrollTop / 
          (questionContentContainer.scrollHeight - questionContentContainer.clientHeight);
          
        // Apply to the numbers container
        questionNumbersContainer.scrollTop = contentScrollPos * 
          (questionNumbersContainer.scrollHeight - questionNumbersContainer.clientHeight);
      };
      
      // Function to sync scrolling from numbers to questions content
      const handleNumbersScroll = () => {
        // Calculate relative scroll position (0-1)
        const numbersScrollPos = questionNumbersContainer.scrollTop / 
          (questionNumbersContainer.scrollHeight - questionNumbersContainer.clientHeight);
          
        // Apply to the content container
        questionContentContainer.scrollTop = numbersScrollPos * 
          (questionContentContainer.scrollHeight - questionContentContainer.clientHeight);
      };
      
      // Add scroll event listeners
      questionContentContainer.addEventListener('scroll', handleContentScroll);
      questionNumbersContainer.addEventListener('scroll', handleNumbersScroll);
      
      return () => {
        // Clean up
        questionContentContainer.removeEventListener('scroll', handleContentScroll);
        questionNumbersContainer.removeEventListener('scroll', handleNumbersScroll);
      };
    }
  }, [isAdmin, examCompleted, questions.length]);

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
    <Container maxWidth="lg" sx={{ 
      minHeight: 'calc(100vh - 16px)',
      py: 2,
      display: 'flex',
      flexDirection: 'column'
    }}>
      <ExamCard>
        <ExamHeader>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 600, letterSpacing: 0.5 }}>
              {examTitle || "Exam Questions"}
            </Typography>
            {isNewAttempt && (
              <Chip 
                label="Second Attempt"
                size="small"
                sx={{ 
                  bgcolor: 'rgba(255,255,255,0.15)',
                  color: 'white',
                  height: '24px',
                  fontWeight: 500
                }}
              />
            )}
          </Box>

          {!isAdmin && !examCompleted && timeLeft !== null && (
            <Box sx={{ 
              display: 'flex', 
              alignItems: 'center',
              gap: 1,
              bgcolor: 'rgba(255,255,255,0.1)',
              py: 0.75,
              px: 2,
              borderRadius: 2
            }}>
              <Timer sx={{ fontSize: 20 }} />
              <Typography variant="subtitle1" fontWeight="600">
                {formatTime(timeLeft)}
              </Typography>
            </Box>
          )}
        </ExamHeader>

        <Box sx={{ 
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}>
          {isAdmin ? (
            <Box sx={{ p: 3 }}>
              <Box sx={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                mb: 3 
              }}>
                <Typography variant="h6" sx={{ color: '#1a237e', fontWeight: 600 }}>
                  Question Management
                </Typography>
                <Button
                  variant="contained"
                  onClick={handleAddQuestion}
                  startIcon={<Add />}
                  sx={{
                    background: 'linear-gradient(45deg, #1a237e, #3949ab)',
                    boxShadow: '0 4px 12px rgba(26,35,126,0.2)',
                    '&:hover': {
                      background: 'linear-gradient(45deg, #3949ab, #1a237e)'
                    }
                  }}
                >
                  Add New Question
                </Button>
              </Box>

              {questions.length === 0 ? (
                <Paper sx={{ 
                  p: 4, 
                  textAlign: 'center', 
                  bgcolor: '#f8fafc',
                  borderRadius: 3,
                  border: '1px dashed #1a237e'
                }}>
                  <Help sx={{ fontSize: 60, color: '#1a237e', opacity: 0.5, mb: 2 }} />
                  <Typography variant="h6" sx={{ color: '#1a237e', fontWeight: 600 }}>
                    No Questions Added Yet
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Start by adding questions to this exam
                  </Typography>
                </Paper>
              ) : (
                <Box>
                  <Box sx={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    mb: 2,
                    p: 2,
                    bgcolor: '#f8fafc',
                    borderRadius: 2
                  }}>
                    <Typography variant="body2" sx={{ color: '#1a237e', fontWeight: 500 }}>
                      Total Questions: {questions.length}
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#1a237e', fontWeight: 500 }}>
                      Showing {indexOfFirstQuestion + 1}-{Math.min(indexOfLastQuestion, questions.length)} of {questions.length}
                    </Typography>
                  </Box>

                  {currentQuestions.map((q, index) => (
                    <Paper
                      key={q._id}
                      elevation={0}
                      sx={{
                        mb: 3,
                        p: 3,
                        borderRadius: 3,
                        border: '1px solid #e0e0e0',
                        borderLeft: '4px solid #1a237e',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          transform: 'translateY(-3px)',
                          boxShadow: '0 8px 24px rgba(0,0,0,0.1)'
                        }
                      }}
                    >
                      <Box sx={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'flex-start', 
                        mb: 2 
                      }}>
                        <Typography 
                          variant="h6" 
                          sx={{ 
                            color: '#1a237e',
                            fontWeight: 600,
                            flex: 1
                          }}
                        >
                          Q{indexOfFirstQuestion + index + 1}: {q.questionText || q.text}
                        </Typography>
                        <Chip
                          label={q.type}
                          color={q.type === "MCQ" ? "primary" : "secondary"}
                          size="small"
                          sx={{
                            fontWeight: 600,
                            ml: 2,
                            background: q.type === "MCQ" 
                              ? 'linear-gradient(45deg, #1a237e, #3949ab)'
                              : 'linear-gradient(45deg, #c2185b, #e91e63)'
                          }}
                        />
                      </Box>

                      {q.type === "MCQ" ? (
                        <Box sx={{ ml: 2 }}>
                          <Typography 
                            variant="subtitle2" 
                            sx={{ 
                              mb: 1,
                              color: '#1a237e',
                              fontWeight: 500
                            }}
                          >
                            Options:
                          </Typography>
                          {q.options.map((opt, idx) => (
                            <Box
                              key={idx}
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                mb: 1,
                                p: 1.5,
                                borderRadius: 2,
                                bgcolor: opt === q.correctAnswer 
                                  ? 'rgba(76, 175, 80, 0.1)' 
                                  : 'rgba(0, 0, 0, 0.02)',
                                border: '1px solid',
                                borderColor: opt === q.correctAnswer 
                                  ? '#4caf50'
                                  : 'transparent',
                                transition: 'all 0.2s ease'
                              }}
                            >
                              <Radio
                                checked={opt === q.correctAnswer}
                                size="small"
                                color="success"
                                disabled
                              />
                              <Typography sx={{ flex: 1 }}>{opt}</Typography>
                              {opt === q.correctAnswer && (
                                <Chip
                                  label="Correct"
                                  color="success"
                                  size="small"
                                  sx={{ 
                                    ml: 1,
                                    fontWeight: 600,
                                    background: 'linear-gradient(45deg, #2e7d32, #4caf50)'
                                  }}
                                />
                              )}
                            </Box>
                          ))}
                        </Box>
                      ) : (
                        <Box sx={{ ml: 2 }}>
                          <Typography 
                            variant="subtitle2" 
                            sx={{ 
                              mb: 1,
                              color: '#1a237e',
                              fontWeight: 500
                            }}
                          >
                            Correct Answer:
                          </Typography>
                          <TextField
                            value={q.correctAnswer}
                            fullWidth
                            variant="outlined"
                            size="small"
                            disabled
                            sx={{ 
                              bgcolor: 'rgba(76, 175, 80, 0.1)',
                              '& .MuiOutlinedInput-root': {
                                borderColor: '#4caf50'
                              }
                            }}
                          />
                        </Box>
                      )}

                      <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
                        <Tooltip title="Delete Question">
                          <IconButton
                            onClick={() => handleDelete(q._id)}
                            color="error"
                            size="small"
                            sx={{ 
                              border: '1px solid',
                              borderColor: 'error.light',
                              '&:hover': {
                                bgcolor: 'error.light',
                                color: 'white'
                              }
                            }}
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
                      mt: 4,
                      gap: 2
                    }}>
                      <Button
                        variant="outlined"
                        disabled={page === 1}
                        onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                        startIcon={<ArrowBack />}
                        size="small"
                        sx={{
                          borderColor: '#1a237e',
                          color: '#1a237e',
                          '&:hover': {
                            borderColor: '#3949ab',
                            bgcolor: 'rgba(26,35,126,0.05)'
                          }
                        }}
                      >
                        Previous
                      </Button>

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
                            fontWeight: 600,
                            color: '#1a237e'
                          },
                          '& .Mui-selected': {
                            bgcolor: '#1a237e !important',
                            color: 'white !important'
                          }
                        }}
                      />

                      <Button
                        variant="outlined"
                        disabled={page === totalPages}
                        onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
                        endIcon={<ArrowForward />}
                        size="small"
                        sx={{
                          borderColor: '#1a237e',
                          color: '#1a237e',
                          '&:hover': {
                            borderColor: '#3949ab',
                            bgcolor: 'rgba(26,35,126,0.05)'
                          }
                        }}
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
                <Box sx={{ 
                  display: 'flex',
                  height: '100%'
                }}>
                  {/* Left sidebar with question navigation */}
                  <Box sx={{ 
                    width: '100px',
                    borderRight: '1px solid rgba(0,0,0,0.08)',
                    bgcolor: '#f0f4f8',
                    p: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    position: 'relative',
                    height: '100%',
                    minHeight: '600px' // Ensure minimum height
                  }}>
                    <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600, color: '#1976d2', position: 'sticky', top: 0, bgcolor: '#f0f4f8', width: '100%', textAlign: 'center', zIndex: 2, py: 1 }}>
                      Questions
                    </Typography>
                    
                    <Box 
                      id="question-number-container"
                      sx={{ 
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        width: '100%',
                        mb: 2,
                        flex: 1,
                        overflowY: 'auto', // Force vertical scroll
                        overflowX: 'hidden', // Hide horizontal scroll
                        maxHeight: 'calc(100vh - 280px)', // Fixed max height based on viewport
                        height: 'auto', // Allow natural height
                        paddingRight: '4px', // Space for scrollbar
                        // Enhanced scrollbar styling
                        '&::-webkit-scrollbar': {
                          width: '8px',
                          backgroundColor: 'rgba(0,0,0,0.05)',
                        },
                        '&::-webkit-scrollbar-track': {
                          backgroundColor: 'rgba(0,0,0,0.05)',
                          borderRadius: '4px',
                        },
                        '&::-webkit-scrollbar-thumb': {
                          backgroundColor: 'rgba(25,118,210,0.4)',
                          borderRadius: '4px',
                          border: '1px solid rgba(0,0,0,0.1)',
                          '&:hover': {
                            backgroundColor: 'rgba(25,118,210,0.6)',
                          }
                        },
                        '&::-webkit-scrollbar-corner': {
                          backgroundColor: 'transparent',
                        },
                        // Firefox scrollbar
                        scrollbarWidth: 'thin',
                        scrollbarColor: 'rgba(25,118,210,0.4) rgba(0,0,0,0.05)',
                        // Force scrollbar to always show
                        scrollbarGutter: 'stable',
                      }}
                      className="question-numbers-scrollable"
                    >
                      {questions.map((question, idx) => (
                        <QuestionNumberButton
                          key={question._id || idx}
                          onClick={() => !questionsBlocked && setCurrentIndexAndScroll(idx)}
                          status={getQuestionStatus(question._id)}
                          variant={currentIndex === idx ? "contained" : "outlined"}
                          current={currentIndex === idx}
                          data-question-idx={idx}
                          className="question-number-button"
                          disabled={questionsBlocked}
                          sx={{
                            flexShrink: 0, // Prevent button shrinking
                            mb: 1, // Consistent margin
                            opacity: questionsBlocked ? 0.5 : 1,
                            cursor: questionsBlocked ? 'not-allowed' : 'pointer'
                          }}
                        >
                          {idx + 1}
                        </QuestionNumberButton>
                      ))}
                    </Box>
                    
                    {/* Legend */}
                    <Box sx={{ 
                      width: '150%', 
                      p: 1, 
                      position: 'sticky', 
                      bottom: 0, 
                      bgcolor: '#f0f4f8',
                      borderTop: '1px solid rgba(0,0,0,0.08)',
                      zIndex: 2,
                      flexShrink: 0 // Prevent legend from shrinking
                    }}>
                      <Typography variant="caption" sx={{ fontWeight: 600, display: 'block', mb: 1, textAlign: 'center' }}>
                        Legend
                      </Typography>
                      
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                        <Box sx={{ width: 15, height: 12, borderRadius: '50%', bgcolor: '#4caf50', mr: 1 }}></Box>
                        <Typography variant="caption">Answered</Typography>
                      </Box>
                      
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                        <Box sx={{ width: 15, height: 12, borderRadius: '50%', bgcolor: '#ffeb3b', mr: 1 }}></Box>
                        <Typography variant="caption">Remind Me</Typography>
                      </Box>
                      
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Box sx={{ width: 15, height: 12, borderRadius: '50%', bgcolor: '#f44336', mr: 1 }}></Box>
                        <Typography variant="caption">Unanswered/Skipped</Typography>
                      </Box>
                    </Box>
                  </Box>
                  
                  {/* Main content area */}
                  <Box sx={{ 
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                  }}>
                    <LinearProgress
                      variant="determinate"
                      value={(currentIndex / questions.length) * 100}
                      sx={{ 
                        height: 3,
                        bgcolor: 'rgba(25,118,210,0.08)',
                        '& .MuiLinearProgress-bar': {
                          background: 'linear-gradient(90deg, #1976d2, #42a5f5)'
                        }
                      }}
                    />

                    <Box sx={{ 
                      px: 3,
                      py: 2,
                      borderBottom: '1px solid rgba(0,0,0,0.08)',
                      bgcolor: '#f8fafc'
                    }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 600, color: '#1976d2' }}>
                          Question {currentIndex + 1} of {questions.length}
                        </Typography>
                        
                        {/* Question Status Count Display */}
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Tooltip title="Questions you have answered">
                            <Chip
                              icon={<Check sx={{ fontSize: '16px', color: '#fff' }} />}
                              label={`${Object.keys(userAnswers).length} Answered`}
                              size="small"
                              sx={{ height: '28px', bgcolor: '#4caf50', color: '#fff', fontWeight: 500 }}
                            />
                          </Tooltip>
                          
                          <Tooltip title="Questions you marked to revisit later">
                            <Chip
                              icon={<Help sx={{ fontSize: '16px', color: '#212121' }} />}
                              label={`${Object.keys(remindMeQuestions).length} Remind Me`}
                              size="small"
                              sx={{ height: '28px', bgcolor: '#ffeb3b', color: '#212121', fontWeight: 500 }}
                            />
                          </Tooltip>
                          
                          <Tooltip title="Questions you haven't answered yet">
                            <Chip
                              icon={<WarningAmber sx={{ fontSize: '16px', color: '#fff' }} />}
                              label={`${questions.length - Object.keys(userAnswers).length} Unanswered`}
                              size="small"
                              sx={{ height: '28px', bgcolor: '#f44336', color: '#fff', fontWeight: 500 }}
                            />
                          </Tooltip>
                        </Box>
                      </Box>
                    </Box>

                    <Box sx={{ 
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      overflow: 'auto',
                      p: 3,
                      bgcolor: '#f8fafc'
                    }}
                      className="question-content-scrollable"
                      id="question-content-container"
                    >
                      {/* 🔒 [FULLSCREEN-SECURITY] Conditional rendering based on fullscreen state */}
                      {questionsBlocked && !isAdmin ? (
                        // Show fullscreen warning instead of questions
                        <Box sx={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          height: '100%',
                          textAlign: 'center',
                          bgcolor: '#fff3e0',
                          border: '2px dashed #ff9800',
                          borderRadius: 2,
                          p: 4
                        }}>
                          <Typography 
                            variant="h4" 
                            sx={{ 
                              color: '#e65100',
                              mb: 2,
                              fontSize: '3rem'
                            }}
                          >
                            🔒
                          </Typography>
                          
                          <Typography 
                            variant="h5" 
                            sx={{ 
                              color: '#e65100',
                              fontWeight: 700,
                              mb: 2
                            }}
                          >
                            Questions Blocked
                          </Typography>
                          
                          <Typography 
                            variant="h6" 
                            sx={{ 
                              color: '#ef6c00',
                              fontWeight: 600,
                              mb: 3,
                              maxWidth: '500px'
                            }}
                          >
                            You have exited fullscreen mode. For security reasons, questions are not accessible outside fullscreen mode.
                          </Typography>
                          
                          <Typography 
                            variant="body1" 
                            sx={{ 
                              color: '#bf360c',
                              mb: 4,
                              maxWidth: '400px'
                            }}
                          >
                            Please return to fullscreen mode to continue the exam. Press F11 or use your browser's fullscreen option to proceed.
                          </Typography>
                          
                          <Button
                            variant="contained"
                            size="large"
                            onClick={() => {
                              // Try to enter fullscreen programmatically
                              const element = document.documentElement;
                              if (element.requestFullscreen) {
                                element.requestFullscreen().catch(console.error);
                              } else if (element.mozRequestFullScreen) {
                                element.mozRequestFullScreen();
                              } else if (element.webkitRequestFullscreen) {
                                element.webkitRequestFullscreen();
                              } else if (element.msRequestFullscreen) {
                                element.msRequestFullscreen();
                              }
                            }}
                            startIcon={<Fullscreen />}
                            sx={{
                              bgcolor: '#ff9800',
                              color: '#fff',
                              fontWeight: 600,
                              py: 1.5,
                              px: 4,
                              fontSize: '1.1rem',
                              '&:hover': {
                                bgcolor: '#f57c00'
                              }
                            }}
                          >
                            Enter Fullscreen Mode
                          </Button>
                          
                          <Typography 
                            variant="caption" 
                            sx={{ 
                              color: '#bf360c',
                              mt: 3,
                              fontStyle: 'italic'
                            }}
                          >
                            This action has been logged for security purposes.
                          </Typography>
                        </Box>
                      ) : (
                        // Show normal question content when in fullscreen or admin
                        <QuestionPaper elevation={0}>
                          <Typography 
                            variant="h6" 
                            gutterBottom
                            sx={{
                              color: '#1976d2',
                              fontWeight: 600,
                              mb: 3
                            }}
                          >
                            {questions[currentIndex].questionText || questions[currentIndex].text}
                          </Typography>

                          <Box sx={{ flex: 1 }}>
                            {questions[currentIndex].type === "MCQ" ? (
                              <RadioGroup
                                value={userAnswers[questions[currentIndex]._id] || ''}
                                onChange={(e) => handleAnswerChange(questions[currentIndex]._id, e.target.value)}
                              >
                                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                                  {/* 🛡️ [SAFETY] Add safety check for options array */}
                                  {(questions[currentIndex].options && Array.isArray(questions[currentIndex].options)) ? 
                                    questions[currentIndex].options.map((opt, idx) => (
                                      <OptionButton
                                        key={idx}
                                        selected={userAnswers[questions[currentIndex]._id] === opt}
                                        onClick={() => handleAnswerChange(questions[currentIndex]._id, opt)}
                                      >
                                        <FormControlLabel
                                          value={opt}
                                          control={
                                            <Radio 
                                              sx={{
                                                color: '#1976d2',
                                              '&.Mui-checked': {
                                                color: '#1976d2'
                                              }
                                            }}
                                          />
                                        }
                                        label={opt}
                                        sx={{ 
                                          width: '100%',
                                          m: 0,
                                          '& .MuiTypography-root': {
                                            color: userAnswers[questions[currentIndex]._id] === opt ? '#1976d2' : 'inherit'
                                          }
                                        }}
                                      />
                                    </OptionButton>
                                    ))
                                  : (
                                    <Alert severity="warning" sx={{ mt: 2 }}>
                                      No options available for this question.
                                    </Alert>
                                  )}
                                </Box>
                              </RadioGroup>
                            ) : (
                              <TextField
                                fullWidth
                                multiline
                                rows={4}
                                placeholder="Write your answer here..."
                                variant="outlined"
                                value={userAnswers[questions[currentIndex]._id] || ''}
                                onChange={(e) => handleAnswerChange(questions[currentIndex]._id, e.target.value)}
                                sx={{ 
                                  '& .MuiOutlinedInput-root': {
                                    bgcolor: '#ffffff',
                                    borderRadius: 2,
                                    '&:hover fieldset': {
                                      borderColor: '#1976d2'
                                    },
                                    '&.Mui-focused fieldset': {
                                      borderColor: '#1976d2'
                                    }
                                  }
                                }}
                              />
                            )}
                          </Box>
                        </QuestionPaper>
                      )}
                    </Box>

                    <Box sx={{
                      p: 2,
                      borderTop: '1px solid rgba(0,0,0,0.08)',
                      bgcolor: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 2
                    }}>
                      <NavigationButton
                        variant="outlined"
                        onClick={handlePrevious}
                        disabled={currentIndex === 0 || loading || (questionsBlocked && !isAdmin)}
                        startIcon={<ArrowBack />}
                        color="primary"
                      >
                        Previous
                      </NavigationButton>

                      <Box sx={{ display: 'flex', gap: 2 }}>
                        {/* Remind Me button - placed before Skip button */}
                        <Button
                          variant="outlined"
                          color="info"
                          onClick={handleRemindMe}
                          disabled={loading || (questionsBlocked && !isAdmin)}
                          startIcon={<Help />}
                          sx={{
                            borderColor: '#ffeb3b',
                            color: '#212121',
                            bgcolor: 'rgba(255, 235, 59, 0.1)',
                            '&:hover': {
                              backgroundColor: 'rgba(255, 235, 59, 0.2)',
                              borderColor: '#fdd835'
                            }
                          }}
                        >
                          Remind Me
                        </Button>
                        
                        <Button
                          variant="outlined"
                          color="warning"
                          onClick={handleSkip}
                          disabled={loading || (questionsBlocked && !isAdmin)}
                          startIcon={<SkipNext />}
                        >
                          Skip
                        </Button>
                        
                        {currentIndex === questions.length - 1 && (
                          <Button
                            variant="contained"
                            onClick={handleSubmit}
                            disabled={!canSubmit || loading || (questionsBlocked && !isAdmin)}
                            color="success"
                            startIcon={<Check />}
                          >
                            {loading ? (
                              <>
                                Submitting
                                <CircularProgress 
                                  size={16} 
                                  sx={{ 
                                    ml: 1,
                                    color: 'white'
                                  }} 
                                />
                              </>
                            ) : (
                              "Submit Exam"
                            )}
                          </Button>
                        )}

                        {currentIndex < questions.length - 1 && (
                          <NavigationButton
                            variant="contained"
                            onClick={handleNext}
                            disabled={!userAnswers[questions[currentIndex]?._id] || loading || (questionsBlocked && !isAdmin)}
                            endIcon={<ArrowForward />}
                            color="primary"
                          >
                            {loading ? (
                              <>
                                Processing 
                                <CircularProgress 
                                  size={16} 
                                  sx={{ 
                                    ml: 1,
                                    color: 'white'
                                  }} 
                                />
                              </>
                            ) : (
                              "Next"
                            )}
                          </NavigationButton>
                        )}
                      </Box>
                    </Box>
                  </Box>
                </Box>
              ) : (
                <Box sx={{ 
                  p: 4,
                  textAlign: 'center',
                  bgcolor: '#f8fafc'
                }}>
                  <Typography 
                    variant="h6" 
                    sx={{ 
                      color: '#1a237e',
                      fontWeight: 600,
                      mb: 3
                    }}
                  >
                    No questions available for this exam.
                  </Typography>
                  <Button
                    variant="contained"
                    onClick={() => navigate('/dashboard')}
                    sx={{
                      background: 'linear-gradient(45deg, #1a237e, #3949ab)',
                      boxShadow: '0 4px 12px rgba(26,35,126,0.2)',
                      '&:hover': {
                        background: 'linear-gradient(45deg, #3949ab, #1a237e)'
                      }
                    }}
                  >
                    Return to Dashboard
                  </Button>
                </Box>
              )}
            </>
          )}
        </Box>
      </ExamCard>
      
      {/* 🆕 [ENHANCED] Session Conflict Modal */}
      <SessionConflictModal
        isOpen={showConflictModal}
        conflictData={conflictData}
        examTitle={examTitle || 'Exam'}
        onContinueExisting={handleContinueExistingSessionInList}
        onStartNew={handleStartNewSessionInList}
        onCancel={() => navigate('/available-exams')}
        isLoading={loading}
      />
    </Container>
  );
};

export default withExamSecurity(QuestionList);

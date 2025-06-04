import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import examAttendanceApi from '../api/examAttendanceApi';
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
  Box,
  Chip,
  Grid,
  Card,
  CardContent,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Divider,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  ExpandMore,
  Search,
  FilterList,
  Sort,
  School,
  AssignmentTurnedIn,
  CheckCircleOutline,
  BarChart,
  Refresh,
  Timeline,
  EmojiEvents
} from '@mui/icons-material';

const ExamHistory = () => {
  const [examHistoryData, setExamHistoryData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recent');
  const [expandedExamId, setExpandedExamId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    console.log('ExamHistory - Component loaded, fetching data...');
    fetchExamHistory();
  }, [statusFilter, sortBy, refreshKey]);

  const fetchExamHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const params = {
        status: statusFilter !== 'all' ? statusFilter : undefined,
        sort: sortBy,
        search: searchTerm.trim() || undefined
      };
      
      console.log('ExamHistory - Fetching exam history with params:', params);
      
      const response = await examAttendanceApi.getMyExamHistory(params);
      console.log('ExamHistory - API response received:', response);
      
      if (!response || !response.data) {
        console.error('Invalid response format:', response);
        setError("Received invalid data format from server");
        setExamHistoryData(null);
        return;
      }
      
      // Transform response if needed
      let historyData = response.data;
      
      // If exams array is not present but attempts or examHistory is, adapt the structure
      if (!historyData.exams && (historyData.attempts || historyData.examHistory)) {
        const examsArray = historyData.attempts || historyData.examHistory || [];
        historyData = {
          ...historyData,
          exams: examsArray.map(attempt => {
            // Transform to expected format if needed
            return {
              examId: attempt.examId || attempt._id,
              title: attempt.examTitle || attempt.title,
              description: attempt.description || '',
              formattedBestScore: attempt.score ? `${attempt.score}/${attempt.totalQuestions || 100}` : 'N/A',
              hasPassed: attempt.passed || attempt.hasPassed || false,
              attempts: Array.isArray(attempt.attempts) ? attempt.attempts : [attempt]
            };
          })
        };
      }
      
      // Create summary data if missing
      if (!historyData.summary) {
        const exams = historyData.exams || [];
        historyData.summary = {
          totalExams: exams.length,
          completedExams: exams.filter(exam => 
            exam.attempts?.some(a => a.status === 'COMPLETED') || 
            exam.status === 'COMPLETED'
          ).length,
          passedExams: exams.filter(exam => exam.hasPassed).length,
          passRate: exams.length ? 
            `${Math.round((exams.filter(exam => exam.hasPassed).length / exams.length) * 100)}%` : 
            '0%'
        };
      }
      
      console.log('Processed exam history data:', historyData);
      setExamHistoryData(historyData);
    } catch (error) {
      console.error('ExamHistory - Error fetching detailed exam history:', error);
      // Extract detailed error message if available
      let errorMessage = "Failed to load your exam history. Please try again later.";
      if (error.response) {
        if (error.response.data?.error || error.response.data?.message) {
          errorMessage = `Error: ${error.response.data.error || error.response.data.message}`;
        } else if (error.response.status) {
          errorMessage = `Server error (${error.response.status}). Please try again later.`;
        }
      } else if (error.message) {
        errorMessage = `Error: ${error.message}`;
      }
      
      setError(errorMessage);
      setExamHistoryData(null);
    } finally {
      setLoading(false);
      console.log('ExamHistory - Data loading completed');
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchExamHistory();
  };

  const handleRefresh = () => {
    setRefreshKey(prevKey => prevKey + 1);
  };

  const handleExpandExam = (examId) => {
    setExpandedExamId(expandedExamId === examId ? null : examId);
  };

  const getStatusChipColor = (status, isPassed) => {
    if (status === 'COMPLETED') {
      return isPassed ? 'success' : 'error';
    } else if (status === 'IN_PROGRESS') {
      return 'warning';
    } else if (status === 'TIMED_OUT') {
      return 'default';
    }
    return 'default';
  };

  const getStatusText = (status, isPassed) => {
    if (status === 'COMPLETED') {
      return isPassed ? 'PASSED' : 'FAILED';
    }
    return status.replace('_', ' ');
  };

  if (loading && !examHistoryData) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <CircularProgress size={60} />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          My Exam History
        </Typography>
        <Button 
          variant="outlined" 
          startIcon={<Refresh />} 
          onClick={handleRefresh}
        >
          Refresh
        </Button>
      </Box>
      
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}
      
      {/* Statistics Cards */}
      {examHistoryData && examHistoryData.summary && (
        <Grid container spacing={2} sx={{ mb: 4 }}>
          <Grid item xs={6} sm={3}>
            <Card sx={{ height: '100%', backgroundColor: '#f5f9ff' }}>
              <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                <School sx={{ fontSize: 40, color: '#3f51b5', mb: 1 }} />
                <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                  {examHistoryData.summary.totalExams}
                </Typography>
                <Typography variant="body2" color="text.secondary">Total Exams</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card sx={{ height: '100%', backgroundColor: '#fff9f5' }}>
              <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                <AssignmentTurnedIn sx={{ fontSize: 40, color: '#f57c00', mb: 1 }} />
                <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                  {examHistoryData.summary.completedExams}
                </Typography>
                <Typography variant="body2" color="text.secondary">Completed Exams</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card sx={{ height: '100%', backgroundColor: '#f5fff9' }}>
              <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                <EmojiEvents sx={{ fontSize: 40, color: '#4caf50', mb: 1 }} />
                <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                  {examHistoryData.summary.passedExams}
                </Typography>
                <Typography variant="body2" color="text.secondary">Passed Exams</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card sx={{ height: '100%', backgroundColor: '#f5f5ff' }}>
              <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                <Timeline sx={{ fontSize: 40, color: '#9c27b0', mb: 1 }} />
                <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                  {examHistoryData.summary.passRate || '0%'}
                </Typography>
                <Typography variant="body2" color="text.secondary">Pass Rate</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}
      
      {/* Filters */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={5}>
            <form onSubmit={handleSearch}>
              <TextField
                fullWidth
                variant="outlined"
                size="small"
                label="Search exams"
                InputProps={{
                  endAdornment: (
                    <IconButton type="submit" size="small">
                      <Search />
                    </IconButton>
                  ),
                }}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </form>
          </Grid>
          <Grid item xs={6} sm={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Status</InputLabel>
              <Select
                value={statusFilter}
                label="Status"
                onChange={(e) => setStatusFilter(e.target.value)}
                startAdornment={<FilterList fontSize="small" sx={{ mr: 1, opacity: 0.6 }} />}
              >
                <MenuItem value="all">All Exams</MenuItem>
                <MenuItem value="IN_PROGRESS">In Progress</MenuItem>
                <MenuItem value="COMPLETED">Completed</MenuItem>
                <MenuItem value="passed">Passed Only</MenuItem>
                <MenuItem value="failed">Failed Only</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={6} sm={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Sort By</InputLabel>
              <Select
                value={sortBy}
                label="Sort By"
                onChange={(e) => setSortBy(e.target.value)}
                startAdornment={<Sort fontSize="small" sx={{ mr: 1, opacity: 0.6 }} />}
              >
                <MenuItem value="recent">Most Recent</MenuItem>
                <MenuItem value="score">Highest Score</MenuItem>
                <MenuItem value="title">Exam Title</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={1} sx={{ display: 'flex', justifyContent: { xs: 'flex-start', sm: 'flex-end' } }}>
            <Tooltip title="Apply filters">
              <Button 
                variant="contained" 
                onClick={fetchExamHistory}
                sx={{ minWidth: 'auto' }}
              >
                <FilterList />
              </Button>
            </Tooltip>
          </Grid>
        </Grid>
      </Paper>
      
      {/* Exam List */}
      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
        </Box>
      )}
      
      {!loading && examHistoryData?.exams?.length === 0 && (
        <Alert severity="info" sx={{ mt: 2 }}>
          No exam history found. Take some exams to see your history here!
        </Alert>
      )}
      
      {!loading && examHistoryData?.exams?.length > 0 && (
        <Box>
          {examHistoryData.exams.map((exam) => (
            <Paper 
              key={exam.examId} 
              sx={{ 
                mb: 2,
                overflow: 'hidden',
                borderLeft: '4px solid',
                borderLeftColor: exam.hasPassed ? '#4caf50' : '#ff9800'
              }}
            >
              {/* Exam Header */}
              <Box 
                sx={{ 
                  p: 2,
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  '&:hover': { backgroundColor: '#f9f9f9' }
                }}
                onClick={() => handleExpandExam(exam.examId)}
              >
                <Box>
                  <Typography variant="h6">{exam.title}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    {exam.description || 'No description available'}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Box sx={{ mr: 2, textAlign: 'right' }}>
                    <Typography variant="body2" fontWeight="medium">Best Score</Typography>
                    <Typography variant="body1" fontWeight="bold">
                      {exam.formattedBestScore}
                    </Typography>
                    <Chip
                      size="small"
                      label={exam.hasPassed ? 'PASSED' : 'NOT PASSED'}
                      color={exam.hasPassed ? 'success' : 'warning'}
                      sx={{ mt: 0.5 }}
                    />
                  </Box>
                  <ExpandMore sx={{ 
                    transform: expandedExamId === exam.examId ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.3s'
                  }} />
                </Box>
              </Box>
              
              {/* Exam Attempts Table */}
              {expandedExamId === exam.examId && (
                <Box>
                  <Divider />
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                          <TableCell>Attempt</TableCell>
                          <TableCell>Start</TableCell>
                          <TableCell>End</TableCell>
                          <TableCell>Duration</TableCell>
                          <TableCell>Score</TableCell>
                          <TableCell>Status</TableCell>
                          <TableCell>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {exam.attempts.map((attempt) => {
                          // Normalize attempt data structure
                          const normalizedAttempt = {
                            attendanceId: attempt.attendanceId || attempt._id || `att-${Math.random().toString(36).substr(2, 9)}`,
                            attemptNumber: attempt.attemptNumber || 1,
                            startDate: attempt.startDate || new Date(attempt.startTime || attempt.createdAt).toLocaleDateString(),
                            startTime: attempt.startTime || new Date(attempt.createdAt).toLocaleTimeString(),
                            endDate: attempt.endDate || (attempt.endTime ? new Date(attempt.endTime).toLocaleDateString() : 'N/A'),
                            endTime: attempt.endTime || 'N/A',
                            duration: attempt.duration || 'N/A',
                            status: attempt.status || (attempt.completed ? 'COMPLETED' : 'IN_PROGRESS'),
                            score: attempt.score || 0,
                            totalQuestions: attempt.totalQuestions || exam.totalQuestions || 0,
                            percentage: attempt.percentage || (attempt.score && attempt.totalQuestions ? 
                              Math.round((attempt.score / attempt.totalQuestions) * 100) : 0),
                            isPassed: attempt.isPassed || attempt.passed || false,
                            canContinue: attempt.canContinue || (attempt.status === 'IN_PROGRESS'),
                            canViewResults: attempt.canViewResults || (attempt.status === 'COMPLETED')
                          };
                          
                          return (
                          <TableRow key={normalizedAttempt.attendanceId} hover>
                            <TableCell>#{normalizedAttempt.attemptNumber}</TableCell>
                            <TableCell>
                              {normalizedAttempt.startDate}<br />
                              <Typography variant="caption" color="text.secondary">
                                {normalizedAttempt.startTime}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              {normalizedAttempt.endDate !== 'N/A' ? (
                                <>
                                  {normalizedAttempt.endDate}<br />
                                  <Typography variant="caption" color="text.secondary">
                                    {normalizedAttempt.endTime}
                                  </Typography>
                                </>
                              ) : 'In Progress'}
                            </TableCell>
                            <TableCell>{normalizedAttempt.duration}</TableCell>
                            <TableCell>
                              {normalizedAttempt.status === 'COMPLETED' ? (
                                <>
                                  {normalizedAttempt.score}/{normalizedAttempt.totalQuestions}
                                  <Typography variant="caption" color="text.secondary" display="block">
                                    ({normalizedAttempt.percentage}%)
                                  </Typography>
                                </>
                              ) : '-'}
                            </TableCell>
                            <TableCell>
                              <Chip 
                                size="small"
                                label={getStatusText(normalizedAttempt.status, normalizedAttempt.isPassed)}
                                color={getStatusChipColor(normalizedAttempt.status, normalizedAttempt.isPassed)}
                              />
                            </TableCell>
                            <TableCell>
                              {normalizedAttempt.canContinue && (
                                <Button 
                                  size="small"
                                  variant="outlined"
                                  component={Link}
                                  to={`/attend-exam/${exam.examId}`}
                                >
                                  Continue
                                </Button>
                              )}
                              {normalizedAttempt.canViewResults && (
                                <Button 
                                  size="small"
                                  variant="outlined"
                                  component={Link}
                                  to={`/exam-results/${exam.examId}`}
                                  sx={{ ml: normalizedAttempt.canContinue ? 1 : 0 }}
                                >
                                  View Results
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  <Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-end' }}>
                    <Button
                      variant="outlined"
                      component={Link}
                      to={`/exam-details/${exam.examId}`}
                    >
                      View Exam Details
                    </Button>
                  </Box>
                </Box>
              )}
            </Paper>
          ))}
        </Box>
      )}
    </Container>
  );
};

export default ExamHistory;

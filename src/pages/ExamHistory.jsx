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

  useEffect(() => {
    fetchExamHistory();
  }, [statusFilter, sortBy]);

  const fetchExamHistory = async () => {
    try {
      setLoading(true);
      
      const params = {
        status: statusFilter,
        sort: sortBy,
        search: searchTerm.trim() || undefined
      };
      
      const response = await examAttendanceApi.getMyExamHistory(params);
      setExamHistoryData(response);
    } catch (error) {
      console.error('Error fetching detailed exam history:', error);
      setError("Failed to load your exam history. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchExamHistory();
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
          onClick={() => fetchExamHistory()}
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
                        {exam.attempts.map((attempt) => (
                          <TableRow key={attempt.attendanceId} hover>
                            <TableCell>#{attempt.attemptNumber}</TableCell>
                            <TableCell>
                              {attempt.startDate}<br />
                              <Typography variant="caption" color="text.secondary">
                                {attempt.startTime}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              {attempt.endDate !== 'N/A' ? (
                                <>
                                  {attempt.endDate}<br />
                                  <Typography variant="caption" color="text.secondary">
                                    {attempt.endTime}
                                  </Typography>
                                </>
                              ) : 'In Progress'}
                            </TableCell>
                            <TableCell>{attempt.duration}</TableCell>
                            <TableCell>
                              {attempt.status === 'COMPLETED' ? (
                                <>
                                  {attempt.score}/{attempt.totalQuestions}
                                  <Typography variant="caption" color="text.secondary" display="block">
                                    ({attempt.percentage}%)
                                  </Typography>
                                </>
                              ) : '-'}
                            </TableCell>
                            <TableCell>
                              <Chip 
                                size="small"
                                label={getStatusText(attempt.status, attempt.isPassed)}
                                color={getStatusChipColor(attempt.status, attempt.isPassed)}
                              />
                            </TableCell>
                            <TableCell>
                              {attempt.canContinue && (
                                <Button 
                                  size="small"
                                  variant="outlined"
                                  component={Link}
                                  to={`/attend-exam/${exam.examId}`}
                                >
                                  Continue
                                </Button>
                              )}
                              {attempt.canViewResults && (
                                <Button 
                                  size="small"
                                  variant="outlined"
                                  component={Link}
                                  to={`/exam-results/${exam.examId}`}
                                  sx={{ ml: attempt.canContinue ? 1 : 0 }}
                                >
                                  View Results
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between' }}>
                    <Button
                      variant="contained"
                      component={Link}
                      to={`/attend-exam/${exam.examId}`}
                    >
                      Take Exam Again
                    </Button>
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

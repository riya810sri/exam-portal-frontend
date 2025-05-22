import React, { useState, useEffect } from 'react';
import { 
  Container, Typography, Box, Paper, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, TablePagination, Chip, 
  CircularProgress, Alert, Card, CardContent, Grid, Tabs, Tab,
  TextField, MenuItem, IconButton, InputAdornment, Button, FormControl,
  InputLabel, Select, Divider
} from '@mui/material';
import { 
  Search, FilterList, Refresh, Person, Assignment, Check, 
  Close, AccessTime, DateRange, ArrowDownward, ArrowUpward
} from '@mui/icons-material';
import { useSnackbar } from 'notistack';
import examAttendanceApi from '../api/examAttendanceApi';
import ProtectedAdminRoute from '../components/ProtectedAdminRoute';

// Helper function to format date
const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleString();
};

const AdminExamHistory = () => {
  // State variables
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [historyData, setHistoryData] = useState({
    history: [],
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
    count: 0,
    summary: { exams: [], users: [] },
    filters: {
      available: {
        status: ['all', 'IN_PROGRESS', 'COMPLETED', 'TIMED_OUT'],
        sort: ['recent', 'score', 'username']
      },
      applied: {
        status: 'all',
        sort: 'recent',
        search: '',
        examId: null,
        userId: null,
        fromDate: null,
        toDate: null
      }
    }
  });
  
  // Active tab state (history, exam summary, user summary)
  const [activeTab, setActiveTab] = useState(0);
  
  // Filter and sorting states
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recent');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedExam, setSelectedExam] = useState('');
  const [selectedUser, setSelectedUser] = useState('');
  const [dateRange, setDateRange] = useState({ from: '', to: '' });
  const [showFilters, setShowFilters] = useState(false);
  
  const { enqueueSnackbar } = useSnackbar();
  
  // Fetch admin exam history data
  const fetchExamHistory = async (pageNum = 1, limit = 10, filters = {}) => {
    try {
      setLoading(true);
      setError(null);
      
      // Prepare filter parameters
      const params = {
        page: pageNum,
        limit,
        status: filters.status !== 'all' ? filters.status : undefined,
        sort: filters.sort || 'recent',
        search: filters.search || undefined,
        examId: filters.examId || undefined,
        userId: filters.userId || undefined,
        fromDate: filters.fromDate || undefined,
        toDate: filters.toDate || undefined
      };
      
      console.log('Fetching admin exam history with params:', params);
      
      const response = await examAttendanceApi.getAdminExamHistory(params);
      
      if (response) {
        console.log('Admin exam history data received:', response);
        setHistoryData(response);
      } else {
        setError('Failed to load exam history data');
      }
    } catch (err) {
      console.error('Error fetching admin exam history:', err);
      setError(err.message || 'Failed to load exam history');
      enqueueSnackbar(err.message || 'Failed to load exam history', { 
        variant: 'error' 
      });
    } finally {
      setLoading(false);
    }
  };
  
  // Initial data load
  useEffect(() => {
    fetchExamHistory(1, rowsPerPage);
  }, []);
  
  // Handle filter changes
  const handleApplyFilters = () => {
    const filters = {
      status: statusFilter,
      sort: sortBy,
      search: searchQuery,
      examId: selectedExam || undefined,
      userId: selectedUser || undefined,
      fromDate: dateRange.from || undefined,
      toDate: dateRange.to || undefined
    };
    
    // Reset to first page when applying new filters
    setPage(0);
    fetchExamHistory(1, rowsPerPage, filters);
  };
  
  // Handle reset filters
  const handleResetFilters = () => {
    setStatusFilter('all');
    setSortBy('recent');
    setSearchQuery('');
    setSelectedExam('');
    setSelectedUser('');
    setDateRange({ from: '', to: '' });
    
    // Reset to first page and fetch with default filters
    setPage(0);
    fetchExamHistory(1, rowsPerPage);
  };
  
  // Handle page change
  const handleChangePage = (event, newPage) => {
    setPage(newPage);
    fetchExamHistory(newPage + 1, rowsPerPage, {
      status: statusFilter,
      sort: sortBy,
      search: searchQuery,
      examId: selectedExam || undefined,
      userId: selectedUser || undefined,
      fromDate: dateRange.from || undefined,
      toDate: dateRange.to || undefined
    });
  };
  
  // Handle rows per page change
  const handleChangeRowsPerPage = (event) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setPage(0);
    fetchExamHistory(1, newRowsPerPage, {
      status: statusFilter,
      sort: sortBy,
      search: searchQuery,
      examId: selectedExam || undefined,
      userId: selectedUser || undefined,
      fromDate: dateRange.from || undefined,
      toDate: dateRange.to || undefined
    });
  };
  
  // Handle tab change
  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  // Render status chip with appropriate color
  const renderStatusChip = (status) => {
    switch (status) {
      case 'COMPLETED':
        return <Chip size="small" label="Completed" color="success" />;
      case 'IN_PROGRESS':
        return <Chip size="small" label="In Progress" color="primary" />;
      case 'TIMED_OUT':
        return <Chip size="small" label="Timed Out" color="error" />;
      default:
        return <Chip size="small" label={status} color="default" />;
    }
  };
  
  // Render result chip (passed/failed)
  const renderResultChip = (passed) => {
    return passed ? 
      <Chip size="small" label="Passed" color="success" icon={<Check />} /> : 
      <Chip size="small" label="Failed" color="error" icon={<Close />} />;
  };

  return (
    <ProtectedAdminRoute>
      <Container maxWidth="xl" sx={{ mt: 4, mb: 8 }}>
        <Typography variant="h4" gutterBottom sx={{ mb: 3, fontWeight: 600 }}>
          Admin Exam History
        </Typography>
        
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}
        
        {/* Tabs for different views */}
        <Paper elevation={0} sx={{ mb: 3, borderRadius: 2 }}>
          <Tabs 
            value={activeTab} 
            onChange={handleTabChange}
            variant="fullWidth"
            sx={{ 
              borderBottom: 1, 
              borderColor: 'divider',
              '& .MuiTab-root': {
                fontWeight: 500,
                py: 2
              }
            }}
          >
            <Tab label="History Records" icon={<Assignment />} iconPosition="start" />
            <Tab label="Exam Summary" icon={<Assignment />} iconPosition="start" />
            <Tab label="User Summary" icon={<Person />} iconPosition="start" />
          </Tabs>
        </Paper>
        
        {/* Search and Filters */}
        <Paper elevation={1} sx={{ p: 2, mb: 3, borderRadius: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 2, mb: showFilters ? 2 : 0 }}>
            <TextField
              label="Search"
              variant="outlined"
              size="small"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              sx={{ flexGrow: 1, minWidth: 200 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
              }}
            />
            
            <Button 
              variant="contained" 
              color="primary"
              onClick={handleApplyFilters}
              sx={{ px: 3 }}
            >
              Search
            </Button>
            
            <Button
              variant="outlined"
              color="primary"
              startIcon={<FilterList />}
              onClick={() => setShowFilters(!showFilters)}
              sx={{ minWidth: 120 }}
            >
              {showFilters ? 'Hide Filters' : 'Show Filters'}
            </Button>
            
            <Button
              variant="outlined"
              color="secondary"
              startIcon={<Refresh />}
              onClick={handleResetFilters}
            >
              Reset
            </Button>
          </Box>
          
          {showFilters && (
            <Box sx={{ mt: 3 }}>
              <Divider sx={{ mb: 3 }} />
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="status-filter-label">Status</InputLabel>
                    <Select
                      labelId="status-filter-label"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      label="Status"
                    >
                      <MenuItem value="all">All Statuses</MenuItem>
                      <MenuItem value="IN_PROGRESS">In Progress</MenuItem>
                      <MenuItem value="COMPLETED">Completed</MenuItem>
                      <MenuItem value="TIMED_OUT">Timed Out</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                
                <Grid item xs={12} sm={6} md={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="sort-by-label">Sort By</InputLabel>
                    <Select
                      labelId="sort-by-label"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      label="Sort By"
                    >
                      <MenuItem value="recent">Most Recent</MenuItem>
                      <MenuItem value="score">Score (Highest)</MenuItem>
                      <MenuItem value="username">Username (A-Z)</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                
                <Grid item xs={12} sm={6} md={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="exam-filter-label">Exam</InputLabel>
                    <Select
                      labelId="exam-filter-label"
                      value={selectedExam}
                      onChange={(e) => setSelectedExam(e.target.value)}
                      label="Exam"
                    >
                      <MenuItem value="">All Exams</MenuItem>
                      {historyData.summary?.exams?.map((exam) => (
                        <MenuItem key={exam.examId} value={exam.examId}>
                          {exam.title}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                
                <Grid item xs={12} sm={6} md={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="user-filter-label">User</InputLabel>
                    <Select
                      labelId="user-filter-label"
                      value={selectedUser}
                      onChange={(e) => setSelectedUser(e.target.value)}
                      label="User"
                    >
                      <MenuItem value="">All Users</MenuItem>
                      {historyData.summary?.users?.map((user) => (
                        <MenuItem key={user.userId} value={user.userId}>
                          {user.name} ({user.username})
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    label="From Date"
                    type="date"
                    size="small"
                    fullWidth
                    value={dateRange.from}
                    onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>
                
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    label="To Date"
                    type="date"
                    size="small"
                    fullWidth
                    value={dateRange.to}
                    onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>
              </Grid>
            </Box>
          )}
        </Paper>
        
        {/* Loading state */}
        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', my: 5 }}>
            <CircularProgress />
          </Box>
        )}
        
        {!loading && activeTab === 0 && (
          <>
            {/* Data Table */}
            <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: 1 }}>
              <Table sx={{ minWidth: 650 }}>
                <TableHead>
                  <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                    <TableCell>Exam Title</TableCell>
                    <TableCell>User</TableCell>
                    <TableCell>Attempt</TableCell>
                    <TableCell>Start Time</TableCell>
                    <TableCell>End Time</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Score</TableCell>
                    <TableCell>Result</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {historyData.history.map((record) => (
                    <TableRow key={record.attendanceId} hover>
                      <TableCell>
                        {record.examTitle}
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                          <Typography variant="body2">{record.user.name}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {record.user.email}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>{record.attemptNumber}</TableCell>
                      <TableCell>{formatDate(record.startTime)}</TableCell>
                      <TableCell>{formatDate(record.endTime)}</TableCell>
                      <TableCell>{renderStatusChip(record.status)}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                          <Typography variant="body2">{record.percentage}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {record.score}/{record.totalQuestions}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>{renderResultChip(record.passed)}</TableCell>
                    </TableRow>
                  ))}
                  
                  {historyData.history.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 3 }}>
                        <Typography variant="body1" color="text.secondary">
                          No exam history records found.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            
            {/* Pagination */}
            <TablePagination
              component="div"
              count={historyData.total || 0}
              page={page}
              onPageChange={handleChangePage}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={handleChangeRowsPerPage}
              rowsPerPageOptions={[5, 10, 25, 50]}
            />
          </>
        )}
        
        {!loading && activeTab === 1 && (
          <Box>
            <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
              Exam Summary
            </Typography>
            
            <Grid container spacing={3}>
              {historyData.summary?.exams?.map((exam) => (
                <Grid item xs={12} sm={6} md={4} key={exam.examId}>
                  <Card sx={{ height: '100%', borderRadius: 2 }}>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        {exam.title}
                      </Typography>
                      
                      <Box sx={{ mt: 2 }}>
                        <Typography variant="body2" color="text.secondary">
                          Total Attempts: <b>{exam.attemptsCount}</b>
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Passed: <b>{exam.passedCount}</b>
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Failed: <b>{exam.failedCount}</b>
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Pass Rate: <b>{Math.round((exam.passedCount / exam.attemptsCount) * 100) || 0}%</b>
                        </Typography>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
              
              {(!historyData.summary?.exams || historyData.summary.exams.length === 0) && (
                <Grid item xs={12}>
                  <Paper sx={{ p: 3, textAlign: 'center' }}>
                    <Typography variant="body1" color="text.secondary">
                      No exam summary data available.
                    </Typography>
                  </Paper>
                </Grid>
              )}
            </Grid>
          </Box>
        )}
        
        {!loading && activeTab === 2 && (
          <Box>
            <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
              User Summary
            </Typography>
            
            <Grid container spacing={3}>
              {historyData.summary?.users?.map((user) => (
                <Grid item xs={12} sm={6} md={4} key={user.userId}>
                  <Card sx={{ height: '100%', borderRadius: 2 }}>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        {user.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        @{user.username}
                      </Typography>
                      
                      <Box sx={{ mt: 2 }}>
                        <Typography variant="body2" color="text.secondary">
                          Total Attempts: <b>{user.attemptsCount}</b>
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Exams Taken: <b>{user.examsCount}</b>
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Passed Exams: <b>{user.passedCount}</b>
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Failed Exams: <b>{user.failedCount}</b>
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Success Rate: <b>{Math.round((user.passedCount / (user.passedCount + user.failedCount)) * 100) || 0}%</b>
                        </Typography>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
              
              {(!historyData.summary?.users || historyData.summary.users.length === 0) && (
                <Grid item xs={12}>
                  <Paper sx={{ p: 3, textAlign: 'center' }}>
                    <Typography variant="body1" color="text.secondary">
                      No user summary data available.
                    </Typography>
                  </Paper>
                </Grid>
              )}
            </Grid>
          </Box>
        )}
      </Container>
    </ProtectedAdminRoute>
  );
};

export default AdminExamHistory;
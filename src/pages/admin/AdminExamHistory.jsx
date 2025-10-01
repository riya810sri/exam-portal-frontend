import React, { useState, useEffect, useCallback } from 'react';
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
import examAttendanceApi from '../../api/examAttendanceApi';
import ProtectedAdminRoute from '../../components/ProtectedAdminRoute';

// Helper function to format date
const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleString();
};

const AdminExamHistory = () => {
  // State variables
  const [loading, setLoading] = useState(true);
  const [filterLoading, setFilterLoading] = useState(false);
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
  
  // Debounced search functionality
  const debouncedSearch = useCallback(
    (() => {
      let timeoutId;
      return (searchTerm) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          if (searchTerm !== searchQuery) {
            setSearchQuery(searchTerm);
            setTimeout(() => {
              handleApplyFilters();
            }, 100);
          }
        }, 500); // 500ms delay
      };
    })(),
    [searchQuery]
  );
  
  // Fetch admin exam history data
  const fetchExamHistory = async (pageNum = 1, limit = 10, filters = {}, isFilterOperation = false) => {
    try {
      if (isFilterOperation) {
        setFilterLoading(true);
      } else {
        setLoading(true);
      }
      setError(null);
      
      console.log('=== FETCH EXAM HISTORY DEBUG ===');
      console.log('Page:', pageNum);
      console.log('Limit:', limit);
      console.log('Raw filters:', filters);
      
      // Prepare filter parameters with proper handling for "all" status
      const params = {
        page: pageNum,
        limit,
        status: filters.status !== 'all' ? filters.status : undefined,
        sort: filters.sort || 'recent',
        search: filters.search || undefined,
        examId: filters.examId || undefined,
        fromDate: filters.fromDate || undefined,
        toDate: filters.toDate || undefined
      };
      
      // Clean up any undefined or empty string values
      Object.keys(params).forEach(key => {
        if (params[key] === undefined || params[key] === '') {
          delete params[key];
        }
      });
      
      // Format dates in ISO format if provided
      if (params.fromDate) {
        // Make sure it's the start of the day
        const fromDate = new Date(params.fromDate);
        fromDate.setHours(0, 0, 0, 0);
        params.fromDate = fromDate.toISOString();
      }
      
      if (params.toDate) {
        // Make sure it's the end of the day
        const toDate = new Date(params.toDate);
        toDate.setHours(23, 59, 59, 999);
        params.toDate = toDate.toISOString();
      }
      
      console.log('Final params for API:', params);
      
      const response = await examAttendanceApi.getAdminExamHistory(params);
      
      if (response) {
        console.log('API Response received:', {
          historyCount: response.history?.length || 0,
          total: response.total,
          page: response.page,
          examsCount: response.summary?.exams?.length || 0,
          usersCount: response.summary?.users?.length || 0
        });
        setHistoryData(response);
      } else {
        console.error('No response received from API');
        setError('Failed to load exam history data');
      }
    } catch (err) {
      console.error('=== API ERROR ===');
      console.error('Error object:', err);
      console.error('Error message:', err.message);
      console.error('Error response:', err.response?.data);
      console.error('Error status:', err.response?.status);
      
      setError(err.message || 'Failed to load exam history');
      enqueueSnackbar(err.message || 'Failed to load exam history', { 
        variant: 'error' 
      });
    } finally {
      setLoading(false);
      setFilterLoading(false);
    }
  };
  
  // Initial data load
  useEffect(() => {
    fetchExamHistory(1, rowsPerPage);
  }, []);
  
  // Handle search form submission
  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    handleApplyFilters();
  };

  // Handle filter changes with Enter key support
  const handleApplyFilters = () => {
    const filters = getCurrentFilters();
    
    console.log('=== APPLYING FILTERS ===');
    console.log('Current filter state:', {
      statusFilter,
      sortBy,
      searchQuery,
      selectedExam,
      dateRange
    });
    console.log('Processed filters:', filters);
    
    // Reset to first page when applying new filters
    setPage(0);
    
    // Fetch data with new filters
    fetchExamHistory(1, rowsPerPage, filters, true);
  };

  // Auto-apply filters when filter values change (except search)
  const handleFilterChange = (filterType, value) => {
    switch (filterType) {
      case 'status':
        setStatusFilter(value);
        break;
      case 'sort':
        setSortBy(value);
        break;
      case 'fromDate':
        setDateRange(prev => ({ ...prev, from: value }));
        break;
      case 'toDate':
        setDateRange(prev => ({ ...prev, to: value }));
        break;
      default:
        return;
    }
    
    // Auto-apply filters after a short delay
    setTimeout(() => {
      handleApplyFilters();
    }, 100);
  };

  // Enhanced search handler
  const handleSearchKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleApplyFilters();
    }
  };
  
  // Handle reset filters
  const handleResetFilters = () => {
    // Reset all filter states
    setStatusFilter('all');
    setSortBy('recent');
    setSearchQuery('');
    setSelectedExam('');
    setDateRange({ from: '', to: '' });
    
    // Reset to first page and fetch with default filters
    setPage(0);
    
    // Use setTimeout to ensure state updates before fetching
    setTimeout(() => {
      fetchExamHistory(1, rowsPerPage, {
        status: 'all',
        sort: 'recent'
      });
    }, 0);
  };
  
  // Helper to get current filter state
  const getCurrentFilters = () => ({
    status: statusFilter,
    sort: sortBy,
    search: searchQuery ? searchQuery.trim() : undefined,
    fromDate: dateRange.from || undefined,
    toDate: dateRange.to || undefined
  });
  
  // Handle page change
  const handleChangePage = (event, newPage) => {
    setPage(newPage);
    fetchExamHistory(newPage + 1, rowsPerPage, getCurrentFilters());
  };
  
  // Handle rows per page change
  const handleChangeRowsPerPage = (event) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setPage(0);
    fetchExamHistory(1, newRowsPerPage, getCurrentFilters());
  };
  
  // Handle tab change
  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
    // If we're changing tabs, make sure we have the latest data
    if (newValue !== activeTab) {
      const filters = getCurrentFilters();
      fetchExamHistory(page + 1, rowsPerPage, filters);
    }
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
          <Box 
            component="form" 
            onSubmit={(e) => {
              e.preventDefault();
              handleApplyFilters();
            }}
            sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 2, mb: showFilters ? 2 : 0 }}
          >
            <TextField
              label="Search"
              variant="outlined"
              size="small"
              value={searchQuery}
              onChange={(e) => {
                const value = e.target.value;
                setSearchQuery(value);
                debouncedSearch(value);
              }}
              sx={{ flexGrow: 1, minWidth: 200 }}
              placeholder="Search by exam title, user name or email"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
              }}
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleApplyFilters();
                }
              }}
            />
            
            <Button 
              variant="contained" 
              color="primary"
              onClick={handleApplyFilters}
              sx={{ px: 3 }}
              type="submit"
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
              color="error"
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
                      onChange={(e) => handleFilterChange('status', e.target.value)}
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
                      onChange={(e) => handleFilterChange('sort', e.target.value)}
                      label="Sort By"
                    >
                      <MenuItem value="recent">Most Recent</MenuItem>
                      <MenuItem value="score">Score (Highest)</MenuItem>
                      <MenuItem value="username">Username (A-Z)</MenuItem>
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
                    onChange={(e) => handleFilterChange('fromDate', e.target.value)}
                    InputLabelProps={{ shrink: true }}
                    helperText="Start date (inclusive)"
                    inputProps={{
                      max: dateRange.to || undefined  // Prevent selecting date after "to" date
                    }}
                  />
                </Grid>
                
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    label="To Date"
                    type="date"
                    size="small"
                    fullWidth
                    value={dateRange.to}
                    onChange={(e) => handleFilterChange('toDate', e.target.value)}
                    InputLabelProps={{ shrink: true }}
                    helperText="End date (inclusive)"
                    inputProps={{
                      min: dateRange.from || undefined  // Prevent selecting date before "from" date
                    }}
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

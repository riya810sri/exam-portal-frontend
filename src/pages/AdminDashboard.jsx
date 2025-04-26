import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import axios from 'axios';
import {
  Container,
  Typography,
  Box,
  Grid,
  Paper,
  Button,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Card,
  CardContent,
  CardActionArea,
  TextField,
  Alert,
  Snackbar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  LinearProgress,
  CircularProgress,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  School,
  Assessment,
  People,
  Security,
  Dashboard,
  WorkspacePremium,
  HourglassEmpty as PendingIcon,
  CheckCircleOutline as ApprovedIcon,
  ArrowForward,
  Refresh,
  Timer,
  Warning
} from '@mui/icons-material';
import { apiRequest } from '../config/api';
import { EndPOINTS } from '../config/endpoints';

// Action Card Component for Quick Actions section
const ActionCard = ({ icon, title, description, to }) => (
  <Card 
    sx={{ 
      borderRadius: 1.5, 
      boxShadow: 1,
      transition: 'all 0.3s ease-in-out',
      '&:hover': { 
        transform: 'translateY(-4px)',
        boxShadow: 5,
      }
    }}
  >
    <CardActionArea 
      component={Link} 
      to={to}
      sx={{ p: 1.5 }}
    >
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
        <Box 
          sx={{ 
            display: 'flex', 
            p: 1, 
            borderRadius: '8px', 
            bgcolor: 'rgba(0,0,0,0.04)'
          }}
        >
          {icon}
        </Box>
        <Box sx={{ flex: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, fontSize: '0.95rem', mb: 0.5 }}>
            {title}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
            {description}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', mt: 0.5 }}>
            <Typography variant="caption" color="primary" sx={{ fontWeight: 500 }}>
              Access
            </Typography>
            <ArrowForward fontSize="inherit" color="primary" sx={{ fontSize: '0.7rem', ml: 0.5 }} />
          </Box>
        </Box>
      </Box>
    </CardActionArea>
  </Card>
);

const AdminDashboard = () => {
  const [certificateData, setCertificateData] = useState({
    name: '',
    certificateId: '',
    directorName: '',
    dateOfIssue: '',
    email: ''
  });
  const { examId } = useParams();
  const [openDialog, setOpenDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });
  const [stats, setStats] = useState({ totalUsers: 0, activeExams: 0, totalCourses: 0 });
  const [activeExamsData, setActiveExamsData] = useState(null);

  useEffect(() => {
    // Fetch users count and active exams when component mounts
    fetchTotalUsers();
    fetchActiveExams();
    
    // Only fetch exam stats if there is an examId
    if (examId) {
      fetchExamStats(examId);
    }
  }, [examId]);

  const fetchTotalUsers = async () => {
    try {
      setLoading(true);
      const sessionId = localStorage.getItem('sessionId');
      const response = await apiRequest(
        EndPOINTS.getAllUsers,
        null,
        {
          headers: {
            Authorization: sessionId
          }
        }
      );
      
      if (Array.isArray(response)) {
        // Update the stats with the total number of users
        setStats(prevStats => ({
          ...prevStats,
          totalUsers: response.length
        }));
        console.log(`Total users fetched: ${response.length}`);
      } else {
        console.error('Unexpected response format from users API:', response);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      setNotification({
        open: true,
        message: 'Failed to fetch users count. Please try again.',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchActiveExams = async () => {
    try {
      setLoading(true);
      const sessionId = localStorage.getItem('sessionId');
      const response = await apiRequest(
        EndPOINTS.getActiveExams,
        null,
        {
          headers: {
            Authorization: sessionId
          }
        }
      );
      
      if (response && response.totalActive !== undefined) {
        // Update the stats with the total number of active exams
        setStats(prevStats => ({
          ...prevStats,
          activeExams: response.totalActive
        }));
        
        // Store active exams data for detailed view
        setActiveExamsData(response);
        console.log(`Active exams fetched: ${response.totalActive}`);
      } else {
        console.error('Unexpected response format from active exams API:', response);
      }
    } catch (error) {
      console.error('Error fetching active exams:', error);
      setNotification({
        open: true,
        message: 'Failed to fetch active exams. Please try again.',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCertificateDialog = () => {
    setOpenDialog(true);
  };

  const handleCloseCertificateDialog = () => {
    setOpenDialog(false);
  };

  const fetchExamStats = async (examId) => {
    try {
      const response = await apiRequest(EndPOINTS.examStatics(examId)); // Use examId here
      setStats({
        totalUsers: response.data.totalUsers,
        activeExams: response.data.activeExams,
        totalCourses: response.data.totalCourses
      });
    } catch (error) {
      console.error('Error fetching exam stats:', error);
    }
  };

  const handleCertificateChange = (e) => {
    const { name, value } = e.target;
    setCertificateData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleGenerateCertificate = async () => {
    setLoading(true);
    try {
      const response = await axios.post('/api/certificate/generate-certificate', certificateData);
      setNotification({
        open: true,
        message: 'Certificate generated successfully!',
        severity: 'success'
      });
      handleCloseCertificateDialog();
    } catch (error) {
      console.error('Error generating certificate:', error);
      setNotification({
        open: true,
        message: 'Failed to generate certificate. Please try again.',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCloseNotification = () => {
    setNotification(prev => ({ ...prev, open: false }));
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', flexDirection: {xs: 'column', sm: 'row'}, justifyContent: 'space-between', alignItems: {xs: 'stretch', sm: 'center'}, mb: 3, gap: 2 }}>
        <Typography variant="h4" sx={{ fontSize: {xs: '1.5rem', sm: '2rem'} }}>Admin Dashboard</Typography>
        <Button 
          variant="contained" 
          color="primary" 
          startIcon={<Add />}
          component={Link}
          to="/exam/create-exam"
          size="medium"
          fullWidth={false}
          sx={{ width: {xs: '100%', sm: 'auto'} }}
        >
          Create New Exam
        </Button>
      </Box>

      <Grid container spacing={4}>
        {/* Quick Actions - Enhanced with modern styling */}
        <Grid item xs={12}>
          <Paper sx={{ p: 3, mb: 4, borderRadius: 2, boxShadow: 3 }}>
            <Typography variant="h5" gutterBottom sx={{ color: '#0d47a1', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Dashboard sx={{ fontSize: 28 }} /> Quick Actions
            </Typography>
            <Divider sx={{ mb: 3 }} />
            
            <Grid container spacing={2}>
              {/* Exam Management Actions */}
              <Grid item xs={12} md={4}>
                <Paper sx={{ p: 2, bgcolor: '#f5f9ff', borderRadius: 2 }}>
                  <Typography variant="h6" sx={{ mb: 2, fontSize: '1.1rem', color: '#1976d2', fontWeight: 600 }}>
                    Exam Management
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <ActionCard 
                      to="/exam/create-exam"
                      icon={<Add sx={{ color: '#4caf50' }} />}
                      title="Create New Exam"
                      description="Create a new exam with questions"
                    />
                    <ActionCard 
                      to="/pending-exams"
                      icon={<PendingIcon sx={{ color: '#ff9800' }} />}
                      title="Pending Exams"
                      description="Review exams waiting for approval"
                    />
                    <ActionCard 
                      to="/approved-exams"
                      icon={<ApprovedIcon sx={{ color: '#2196f3' }} />}
                      title="Approved Exams"
                      description="View & manage approved exams"
                    />
                  </Box>
                </Paper>
              </Grid>
              
              {/* User Management Actions */}
              <Grid item xs={12} md={4}>
                <Paper sx={{ p: 2, bgcolor: '#f6fff7', borderRadius: 2 }}>
                  <Typography variant="h6" sx={{ mb: 2, fontSize: '1.1rem', color: '#2e7d32', fontWeight: 600 }}>
                    User Management
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <ActionCard 
                      to="/create-role"
                      icon={<School sx={{ color: '#673ab7' }} />}
                      title="Create Role"
                      description="Create new user roles"
                    />
                    <ActionCard 
                      to="/assign-role"
                      icon={<Security sx={{ color: '#e91e63' }} />}
                      title="Assign Role"
                      description="Assign roles to users"
                    />
                    <ActionCard 
                      to="/admin-register"
                      icon={<People sx={{ color: '#3f51b5' }} />}
                      title="Create Admin"
                      description="Register a new admin user"
                    />
                  </Box>
                </Paper>
              </Grid>
              
              {/* Analytics & Reports */}
              <Grid item xs={12} md={4}>
                <Paper sx={{ p: 2, bgcolor: '#fff8f5', borderRadius: 2 }}>
                  <Typography variant="h6" sx={{ mb: 2, fontSize: '1.1rem', color: '#d84315', fontWeight: 600 }}>
                    Reports & Analysis
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <ActionCard 
                      to="/exam-history"
                      icon={<Assessment sx={{ color: '#607d8b' }} />}
                      title="Exam History"
                      description="View completed exams & results"
                    />
                    <ActionCard 
                      to="/exam-dashboard"
                      icon={<Dashboard sx={{ color: '#795548' }} />}
                      title="Exam Dashboard"
                      description="Overview of exam activities"
                    />
                    <ActionCard 
                      to="/exam"
                      icon={<Edit sx={{ color: '#9c27b0' }} />}
                      title="Manage All Exams"
                      description="Edit or delete existing exams"
                    />
                  </Box>
                </Paper>
              </Grid>
            </Grid>
          </Paper>
        </Grid>
      </Grid>

      {/* Quick Stats */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={4}>
          <Paper sx={{ p: {xs: 1.5, sm: 2}, textAlign: 'center', borderTop: '4px solid #2196f3' }}>
            <Typography variant="h6" sx={{ fontSize: {xs: '0.9rem', sm: '1.25rem'} }}>Total Users</Typography>
            <Typography variant="h4" sx={{ fontSize: {xs: '1.5rem', sm: '2.125rem'} }}>{stats.totalUsers}</Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <Paper sx={{ p: {xs: 1.5, sm: 2}, textAlign: 'center', borderTop: '4px solid #4caf50' }}>
            <Typography variant="h6" sx={{ fontSize: {xs: '0.9rem', sm: '1.25rem'} }}>Active Exams</Typography>
            <Typography variant="h4" sx={{ fontSize: {xs: '1.5rem', sm: '2.125rem'} }}>{stats.activeExams}</Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: {xs: 1.5, sm: 2}, textAlign: 'center', borderTop: '4px solid #ff9800' }}>
            <Typography variant="h6" sx={{ fontSize: {xs: '0.9rem', sm: '1.25rem'} }}>Total Courses</Typography>
            <Typography variant="h4" sx={{ fontSize: {xs: '1.5rem', sm: '2.125rem'} }}>{stats.totalCourses}</Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* Active Exams Details Section */}
      {activeExamsData && (
        <Paper sx={{ p: {xs: 2, sm: 3}, mb: 4 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h5" sx={{ color: '#0d47a1', fontSize: {xs: '1.2rem', sm: '1.5rem'} }}>
              Active Exam Sessions
            </Typography>
            <Tooltip title="Refresh active exams">
              <IconButton onClick={fetchActiveExams} size="small" color="primary">
                <Refresh />
              </IconButton>
            </Tooltip>
          </Box>
          <Typography variant="body2" sx={{ mb: 3, fontSize: {xs: '0.8rem', sm: '0.875rem'} }}>
            {activeExamsData.totalActive} active exam sessions across {activeExamsData.examSummary?.length || 0} different exams.
          </Typography>

          {/* Summary by exam */}
          <Typography variant="h6" sx={{ mb: 2, fontSize: '1rem', color: '#1976d2' }}>Exams with Active Sessions</Typography>
          <TableContainer component={Paper} variant="outlined" sx={{ mb: 4 }}>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#f5f5f5' }}>
                  <TableCell>Exam Title</TableCell>
                  <TableCell align="center">Active Sessions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {activeExamsData.examSummary && activeExamsData.examSummary.map((exam) => (
                  <TableRow key={exam.examId} hover>
                    <TableCell>{exam.title}</TableCell>
                    <TableCell align="center">
                      <Chip 
                        label={exam.activeSessions} 
                        size="small"
                        color="primary"
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          
          {/* Active Sessions */}
          <Typography variant="h6" sx={{ mb: 2, fontSize: '1rem', color: '#1976d2' }}>Active Session Details</Typography>
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#f5f5f5' }}>
                  <TableCell>Exam</TableCell>
                  <TableCell>User</TableCell>
                  <TableCell>Started</TableCell>
                  <TableCell align="center">Progress</TableCell>
                  <TableCell align="center">Time Status</TableCell>
                  <TableCell>Attempt</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {activeExamsData.activeSessions && activeExamsData.activeSessions.map((session) => (
                  <TableRow key={session.sessionId} hover>
                    <TableCell>
                      <Tooltip title={session.exam.description || 'No description'} arrow>
                        <span>{session.exam.title}</span>
                      </Tooltip>
                    </TableCell>
                    <TableCell>
                      <Tooltip title={session.user.email} arrow>
                        <span>{session.user.name}</span>
                      </Tooltip>
                    </TableCell>
                    <TableCell>
                      <Tooltip title={new Date(session.startTime).toLocaleString()} arrow>
                        <span>{session.elapsedTime} ago</span>
                      </Tooltip>
                    </TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <LinearProgress 
                          variant="determinate" 
                          value={session.progress.percentComplete} 
                          sx={{ flexGrow: 1, height: 8, borderRadius: 1 }} 
                        />
                        <Typography variant="caption">
                          {session.progress.attemptedQuestions}/{session.progress.totalQuestions}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell align="center">
                      <Chip 
                        label={session.timeStatus}
                        size="small"
                        icon={session.timeStatus === 'critical' ? <Warning fontSize="small" /> : <Timer fontSize="small" />}
                        color={session.timeStatus === 'critical' ? 'error' : 'warning'}
                        variant={session.timeStatus === 'critical' ? 'filled' : 'outlined'}
                      />
                    </TableCell>
                    <TableCell align="center">{session.attemptNumber}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {/* Certificate Management Section */}
      {/* <Paper sx={{ p: {xs: 2, sm: 3}, mb: 4 }}>
        <Typography variant="h5" gutterBottom sx={{ color: '#0d47a1', fontSize: {xs: '1.2rem', sm: '1.5rem'} }}>
          Certificate Management
        </Typography>
        <Typography variant="body2" sx={{ mb: 3, fontSize: {xs: '0.8rem', sm: '0.875rem'} }}>
          Generate and manage certificates for students.
        </Typography>
        <Button 
          variant="contained" 
          color="primary" 
          startIcon={<WorkspacePremium />}
          onClick={handleOpenCertificateDialog}
          sx={{ mb: 2, width: {xs: '100%', sm: 'auto'} }}
          size="medium"
        >
          Generate New Certificate
        </Button>
      </Paper> */}

      {/* Exam Management Section */}
      <Paper sx={{ p: {xs: 2, sm: 3}, mb: 4 }}>
        <Typography variant="h5" gutterBottom sx={{ color: '#0d47a1', fontSize: {xs: '1.2rem', sm: '1.5rem'} }}>
          Exam Management
        </Typography>
        <Typography variant="body2" sx={{ mb: 3, fontSize: {xs: '0.8rem', sm: '0.875rem'} }}>
          Create, manage, and monitor exams for your students.
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={6}>
            <Card sx={{ height: '100%' }}>
              <CardActionArea 
                component={Link} 
                to="/exam/create-exam" 
                sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
              >
                <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexGrow: 1, p: {xs: 1.5, sm: 2} }}>
                  <Add color="primary" sx={{ fontSize: {xs: 36, sm: 48}, mb: 1 }} />
                  <Typography variant="h6" component="div" align="center" sx={{ fontSize: {xs: '1rem', sm: '1.25rem'} }}>
                    Create Exam
                  </Typography>
                  <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 1, fontSize: {xs: '0.75rem', sm: '0.875rem'} }}>
                    Create a new exam with customizable settings
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
          
          <Grid item xs={12} sm={6} md={6}>
            <Card sx={{ height: '100%' }}>
              <CardActionArea 
                component={Link} 
                to="/exam" 
                sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
              >
                <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexGrow: 1, p: {xs: 1.5, sm: 2} }}>
                  <Assessment color="primary" sx={{ fontSize: {xs: 36, sm: 48}, mb: 1 }} />
                  <Typography variant="h6" component="div" align="center" sx={{ fontSize: {xs: '1rem', sm: '1.25rem'} }}>
                    Manage Exams
                  </Typography>
                  <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 1, fontSize: {xs: '0.75rem', sm: '0.875rem'} }}>
                    View and edit existing exams
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        </Grid>
      </Paper>

      {/* Role Management Section 
      <Paper sx={{ p: {xs: 2, sm: 3}, mb: 4 }}>
        <Typography variant="h5" gutterBottom sx={{ color: '#0d47a1', fontSize: {xs: '1.2rem', sm: '1.5rem'} }}>
          Role Management
        </Typography>
        <Typography variant="body2" sx={{ mb: 3, fontSize: {xs: '0.8rem', sm: '0.875rem'} }}>
          Manage user roles and permissions across the platform.
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={4}>
            <Button 
              component={Link} 
              to="/create-role" 
              variant="contained" 
              color="primary"
              startIcon={<Add />}
              fullWidth
              size="medium"
              sx={{ py: {xs: 1, sm: 1.5}, fontSize: {xs: '0.8rem', sm: '0.875rem'} }}
            >
              Create New Role
            </Button>
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <Button 
              component={Link} 
              to="/assign-role" 
              variant="contained" 
              color="secondary"
              startIcon={<People />}
              fullWidth
              size="medium"
              sx={{ py: {xs: 1, sm: 1.5}, fontSize: {xs: '0.8rem', sm: '0.875rem'} }}
            >
              Assign Role to User
            </Button>
          </Grid>
          <Grid item xs={12} md={4}>
            <Button 
              component={Link} 
              to="/check-role" 
              variant="contained" 
              color="info"
              startIcon={<Security />}
              fullWidth
              size="medium"
              sx={{ py: {xs: 1, sm: 1.5}, fontSize: {xs: '0.8rem', sm: '0.875rem'} }}
            >
              Check User Roles
            </Button>
          </Grid>
        </Grid>
      </Paper>*/}

      {/* Certificate Generation Dialog */}
      <Dialog open={openDialog} onClose={handleCloseCertificateDialog} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontSize: {xs: '1.1rem', sm: '1.25rem'} }}>Generate New Certificate</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} md={6}>
              <TextField
                name="name"
                label="Student Name"
                value={certificateData.name}
                onChange={handleCertificateChange}
                fullWidth
                required
                margin="normal"
                size="small"
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                name="certificateId"
                label="Certificate ID"
                value={certificateData.certificateId}
                onChange={handleCertificateChange}
                fullWidth
                required
                margin="normal"
                size="small"
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                name="directorName"
                label="Director Name"
                value={certificateData.directorName}
                onChange={handleCertificateChange}
                fullWidth
                required
                margin="normal"
                size="small"
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                name="dateOfIssue"
                label="Date of Issue"
                value={certificateData.dateOfIssue}
                onChange={handleCertificateChange}
                placeholder="e.g., 14th June 2023"
                fullWidth
                required
                margin="normal"
                size="small"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                name="email"
                label="Student Email"
                type="email"
                value={certificateData.email}
                onChange={handleCertificateChange}
                fullWidth
                required
                margin="normal"
                size="small"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseCertificateDialog} size="small">Cancel</Button>
          <Button 
            onClick={handleGenerateCertificate} 
            variant="contained" 
            color="primary"
            disabled={loading}
            size="small"
          >
            {loading ? 'Generating...' : 'Generate Certificate'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Notification Snackbar */}
      <Snackbar 
        open={notification.open} 
        autoHideDuration={6000} 
        onClose={handleCloseNotification}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={handleCloseNotification} severity={notification.severity} sx={{ width: '100%' }}>
          {notification.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default AdminDashboard;
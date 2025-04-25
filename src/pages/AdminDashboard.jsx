import React, { useState } from 'react';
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
  DialogActions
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
  CheckCircleOutline as ApprovedIcon
} from '@mui/icons-material';
import { apiRequest } from '../config/api';
import { EndPOINTS } from '../config/endpoints';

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
        {/* Quick Actions */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" gutterBottom>
              Quick Actions
            </Typography>
            <Divider sx={{ mb: 2 }} />
            <List>
              <ListItem button component={Link} to="/exam/create-exam">
                <ListItemIcon>
                  <Add />
                </ListItemIcon>
                <ListItemText primary="Create Exam" />
              </ListItem>
              <ListItem button component={Link} to="/create-role">
                <ListItemIcon>
                  <People />
                </ListItemIcon>
                <ListItemText primary="Create Role" />
              </ListItem>
              <ListItem button component={Link} to="/assign-role">
                <ListItemIcon>
                  <Security />
                </ListItemIcon>
                <ListItemText primary="Assign Role" />
              </ListItem>
              <ListItem button component={Link} to="/pending-exams">
                <ListItemIcon>
                  <PendingIcon />
                </ListItemIcon>
                <ListItemText primary="Pending Exams" />
              </ListItem>
              <ListItem button component={Link} to="/approved-exams">
                <ListItemIcon>
                  <ApprovedIcon />
                </ListItemIcon>
                <ListItemText primary="Approved Exams" />
              </ListItem>
            </List>
          </Paper>
        </Grid>
      </Grid>

      {/* Quick Stats */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={4}>
          <Paper sx={{ p: {xs: 1.5, sm: 2}, textAlign: 'center', borderTop: '4px solid #2196f3' }}>
            <Typography variant="h6" sx={{ fontSize: {xs: '0.9rem', sm: '1.25rem'} }}>Total Users</Typography>
            <Typography variant="h4" sx={{ fontSize: {xs: '1.5rem', sm: '2.125rem'} }}>0</Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <Paper sx={{ p: {xs: 1.5, sm: 2}, textAlign: 'center', borderTop: '4px solid #4caf50' }}>
            <Typography variant="h6" sx={{ fontSize: {xs: '0.9rem', sm: '1.25rem'} }}>Active Exams</Typography>
            <Typography variant="h4" sx={{ fontSize: {xs: '1.5rem', sm: '2.125rem'} }}>0</Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: {xs: 1.5, sm: 2}, textAlign: 'center', borderTop: '4px solid #ff9800' }}>
            <Typography variant="h6" sx={{ fontSize: {xs: '0.9rem', sm: '1.25rem'} }}>Total Courses</Typography>
            <Typography variant="h4" sx={{ fontSize: {xs: '1.5rem', sm: '2.125rem'} }}>0</Typography>
          </Paper>
        </Grid>
      </Grid>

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
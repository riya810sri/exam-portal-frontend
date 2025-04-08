import React, { useState } from 'react';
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
  QuestionAnswer,
  Checklist,
  WorkspacePremium
} from '@mui/icons-material';

const AdminDashboard = () => {
  const [certificateData, setCertificateData] = useState({
    name: '',
    certificateId: '',
    directorName: '',
    dateOfIssue: '',
    email: ''
  });
  const [openDialog, setOpenDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });

  const handleOpenCertificateDialog = () => {
    setOpenDialog(true);
  };

  const handleCloseCertificateDialog = () => {
    setOpenDialog(false);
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
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">Admin Dashboard</Typography>
        <Button 
          variant="contained" 
          color="primary" 
          startIcon={<Add />}
          component={Link}
          to="/exam/create-exam"
        >
          Create New Exam
        </Button>
      </Box>

      {/* Quick Stats */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2, textAlign: 'center', borderTop: '4px solid #2196f3' }}>
            <Typography variant="h6">Total Users</Typography>
            <Typography variant="h4">0</Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2, textAlign: 'center', borderTop: '4px solid #4caf50' }}>
            <Typography variant="h6">Active Exams</Typography>
            <Typography variant="h4">0</Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2, textAlign: 'center', borderTop: '4px solid #ff9800' }}>
            <Typography variant="h6">Total Courses</Typography>
            <Typography variant="h4">0</Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* Certificate Management Section */}
      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h5" gutterBottom sx={{ color: '#0d47a1' }}>
          Certificate Management
        </Typography>
        <Typography variant="body2" sx={{ mb: 3 }}>
          Generate and manage certificates for students.
        </Typography>
        <Button 
          variant="contained" 
          color="primary" 
          startIcon={<WorkspacePremium />}
          onClick={handleOpenCertificateDialog}
          sx={{ mb: 2 }}
        >
          Generate New Certificate
        </Button>
      </Paper>

      {/* Exam Management Section */}
      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h5" gutterBottom sx={{ color: '#0d47a1' }}>
          Exam Management
        </Typography>
        <Typography variant="body2" sx={{ mb: 3 }}>
          Create, manage, and monitor exams for your students.
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ height: '100%' }}>
              <CardActionArea 
                component={Link} 
                to="/exam/create-exam" 
                sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
              >
                <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexGrow: 1 }}>
                  <Add color="primary" sx={{ fontSize: 48, mb: 2 }} />
                  <Typography variant="h6" component="div" align="center">
                    Create Exam
                  </Typography>
                  <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 1 }}>
                    Create a new exam with customizable settings
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ height: '100%' }}>
              <CardActionArea 
                component={Link} 
                to="/exam" 
                sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
              >
                <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexGrow: 1 }}>
                  <Assessment color="primary" sx={{ fontSize: 48, mb: 2 }} />
                  <Typography variant="h6" component="div" align="center">
                    Manage Exams
                  </Typography>
                  <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 1 }}>
                    View and edit existing exams
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ height: '100%' }}>
              <CardActionArea 
                component={Link} 
                to="/exam/statistics" 
                sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
              >
                <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexGrow: 1 }}>
                  <Checklist color="primary" sx={{ fontSize: 48, mb: 2 }} />
                  <Typography variant="h6" component="div" align="center">
                    Exam Results
                  </Typography>
                  <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 1 }}>
                    View student results and analytics
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ height: '100%' }}>
              <CardActionArea 
                component={Link} 
                to="/exam/questions" 
                sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
              >
                <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexGrow: 1 }}>
                  <QuestionAnswer color="primary" sx={{ fontSize: 48, mb: 2 }} />
                  <Typography variant="h6" component="div" align="center">
                    Question Bank
                  </Typography>
                  <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 1 }}>
                    Manage question pool for exams
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        </Grid>
      </Paper>

      {/* Role Management Section */}
      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h5" gutterBottom sx={{ color: '#0d47a1' }}>
          Role Management
        </Typography>
        <Typography variant="body2" sx={{ mb: 3 }}>
          Manage user roles and permissions across the platform.
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <Button 
              component={Link} 
              to="/create-role" 
              variant="contained" 
              color="primary"
              startIcon={<Add />}
              fullWidth
              sx={{ py: 1.5 }}
            >
              Create New Role
            </Button>
          </Grid>
          <Grid item xs={12} md={4}>
            <Button 
              component={Link} 
              to="/assign-role" 
              variant="contained" 
              color="secondary"
              startIcon={<People />}
              fullWidth
              sx={{ py: 1.5 }}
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
              sx={{ py: 1.5 }}
            >
              Check User Roles
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Certificate Generation Dialog */}
      <Dialog open={openDialog} onClose={handleCloseCertificateDialog} maxWidth="md" fullWidth>
        <DialogTitle>Generate New Certificate</DialogTitle>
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
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseCertificateDialog}>Cancel</Button>
          <Button 
            onClick={handleGenerateCertificate} 
            variant="contained" 
            color="primary"
            disabled={loading}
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
import { useState, useEffect } from 'react'
import { BrowserRouter as Router, Route, Routes, Navigate, useLocation, useNavigate } from 'react-router-dom'
import Header from './components/layout/Header.jsx'
import Footer from './components/layout/Footer.jsx'
import Home from './pages/Home.jsx'
import CreateExam from './pages/exam/CreateExam.jsx'
import ExamList from './pages/exam/ExamList.jsx'
import ExamDetails from './pages/exam/ExamDetails.jsx'
import About from './pages/About.jsx'
import Register from './pages/auth/Register.jsx'
import Dashboard from './pages/Dashboard.jsx'
import MyCourses from './pages/MyExam.jsx'
import Support from './pages/Support.jsx'
import Layout from './Layout.jsx'
import AddQuestionPage from "./pages/exam/AddQuestionPage.jsx";
import './App.css'
import Login from './pages/auth/Login.jsx'
import AdminDashboard from './pages/admin/AdminDashboard.jsx'
import ProtectedAdminRoute from './components/ProtectedAdminRoute'
import ProtectedRoute from './components/ProtectedRoute'
import CreateRole from './pages/admin/CreateRole.jsx'
import AssignRole from './pages/admin/AssignRole.jsx'
import RoleManagement from './pages/admin/RoleManagement.jsx'
import UserRolesManagement from './pages/admin/UserRolesManagement.jsx'
import QuestionForm from './pages/exam/QuestionForm.jsx'
import QuestionList from './pages/exam/QuestionList.jsx'
import AvailableExams from './pages/exam/AvailableExams.jsx'
import ExamResults from './pages/exam/ExamResults.jsx'
import ExamDashboard from './pages/exam/ExamDashboard.jsx'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns'
import AllExam from './pages/AllExam.jsx'
import ExamHistory from './pages/ExamHistory.jsx'
import PendingExams from './pages/admin/PendingExams.jsx'
import ApprovedExams from './pages/admin/ApprovedExams.jsx'
import ExamStartPage from './pages/exam/ExamStartPage.jsx'
import ExamsList from './pages/exam/ExamsList.jsx'
import OTPVerification from './pages/auth/OTPVerification.jsx'
import ManageExamQuestions from './pages/exam/ManageExamQuestions.jsx'
import { SnackbarProvider } from 'notistack'
import EditExam from './pages/exam/EditExam.jsx'
import ForgotPassword from './pages/auth/ForgotPassword.jsx'
import ResetPassword from './pages/auth/ResetPassword.jsx'
import AdminExamHistory from './pages/admin/AdminExamHistory.jsx';

// Routes that should not display header and footer
const noHeaderFooterRoutes = ['/attend-exam'];

// AppContent component to handle conditional rendering
function AppContent() {
  const location = useLocation();
   const navigate = useNavigate()
  // Check if current path matches any route that should not have header/footer
  const shouldShowHeaderFooter = !noHeaderFooterRoutes.some(route => 
    location.pathname.startsWith(route)
  );

 // Function to check if the token has expired
 const checkSessionExpiry = () => {
  const sessionId = localStorage.getItem("sessionId");
  const expiryTime = localStorage.getItem("expiryTime");

  if (sessionId && expiryTime) {
    const currentTime = Date.now();
    if (currentTime > expiryTime) {
      // Token expired, logout user
      localStorage.removeItem("sessionId");
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("expiryTime");

      // Redirect to login
      navigate("/login");
    }
  }
};

useEffect(() => {
  checkSessionExpiry(); // Check session expiry on page load

  // Optionally, you can also check for session expiry at regular intervals
  const intervalId = setInterval(() => {
    checkSessionExpiry();
  }, 10000); // Check every 10 seconds

  // Clean up the interval on component unmount
  return () => clearInterval(intervalId);
}, [navigate]);


  
  return (
    <>
      {shouldShowHeaderFooter && <Header />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/exam" element={<ExamList />} />
        <Route path="/exam/:id" element={<ExamDetails />}/>
        {/* Add route for exam-details to match Dashboard links */}
        <Route path="/exam-details/:id" element={<ExamDetails />}/>

        <Route path="/exam/:examId/add-question" element={<QuestionForm />} />
        <Route path="/admin/exams/:examId/add-question" element={<AddQuestionPage />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/available-exams" element={<AvailableExams />} />
       
        <Route path="/about" element={<About />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-otp" element={<OTPVerification />} />
        
        {/* Updated ExamHistory route to be protected and use Layout */}
        <Route path="/exam-history" element={
          <ProtectedRoute>
            <Layout>
              <ExamHistory />
            </Layout>
          </ProtectedRoute>
        } />
        
        {/* Protected user routes with the sidebar layout */}
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <Layout>
              <Dashboard />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/my-exam" element={
          <ProtectedRoute>
            <Layout>
              <MyCourses />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/all-exam" element={
          <ProtectedRoute>
            <Layout>
              <AllExam />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/support" element={
          <ProtectedRoute>
            <Layout>
              <Support />
            </Layout>
          </ProtectedRoute>
        } />
        
        {/* Exam Routes */}
        <Route path="/exam-dashboard" element={
          <ProtectedRoute>
            <Layout>
              <ExamDashboard />
            </Layout>
          </ProtectedRoute>
        } />
        
        <Route path="/available-exams" element={
          <ProtectedRoute>
            <Layout>
              <AvailableExams />
            </Layout>
          </ProtectedRoute>
        } />
        
        {/* New route for exams list with pass status */}
        <Route path="/exams" element={
          <ProtectedRoute>
            <Layout>
              <ExamsList />
            </Layout>
          </ProtectedRoute>
        } />
        
        {/* New exam start page with pass status restriction */}
        <Route path="/exam/:examId/start" element={
          <ProtectedRoute>
            <Layout>
              <ExamStartPage />
            </Layout>
          </ProtectedRoute>
        } />
        
        {/* Exam taking route (no header/footer for distraction-free experience) */}
        <Route path="/attend-exam/:examId" element={
          <ProtectedRoute>
            {/* <AttendExam /> */}
            <QuestionList />
          </ProtectedRoute>
        } />
        
        <Route path="/exam-results/:examId" element={
          <ProtectedRoute>
            <Layout>
              <ExamResults />
            </Layout>
          </ProtectedRoute>
        } />

        {/* Admin routes */}
        <Route path="/admin" element={
          <ProtectedAdminRoute>
            <Layout>
              <AdminDashboard />
            </Layout>
          </ProtectedAdminRoute>
        } />
        
        {/* Add the new Approved Exams route */}
        <Route path="/approved-exams" element={
          <ProtectedAdminRoute>
            <Layout>
              <ApprovedExams />
            </Layout>
          </ProtectedAdminRoute>
        } />
        
        {/* Pending Exams route */}
        <Route path="/pending-exams" element={
          <ProtectedAdminRoute>
            <Layout>
              <PendingExams />
            </Layout>
          </ProtectedAdminRoute>
        } />
        
        {/* Role Management Routes */}
        <Route path="/create-role" element={
          <ProtectedAdminRoute>
            <Layout>
              <CreateRole />
            </Layout>
          </ProtectedAdminRoute>
        } />
        <Route path="/assign-role" element={
          <ProtectedAdminRoute>
            <Layout>
              <AssignRole />
            </Layout>
          </ProtectedAdminRoute>
        } />
        <Route path="/role-management" element={
          <ProtectedAdminRoute>
            <Layout>
              <RoleManagement />
            </Layout>
          </ProtectedAdminRoute>
        } />
        <Route path="/user-roles-management" element={
          <ProtectedAdminRoute>
            <Layout>
              <UserRolesManagement />
            </Layout>
          </ProtectedAdminRoute>
        } />
        
        {/* <Route path="/exam/create-exam" element={<CreateExam />} /> */}
        <Route path="/exam/create-exam" element={
          <ProtectedAdminRoute>
            <Layout>
              <CreateExam />
            </Layout>
          </ProtectedAdminRoute>
        } />
        
        {/* Add the new ManageExamQuestions route */}
        <Route path="/manage-exam-questions/:examId" element={
          <ProtectedAdminRoute>
            <Layout>
              <ManageExamQuestions />
            </Layout>
          </ProtectedAdminRoute>
        } />
        
        {/* Add routes for exam questions management */}
        <Route path="/exam/:examId/questions" element={
          <ProtectedAdminRoute>
            <Layout>
              <ManageExamQuestions />
            </Layout>
          </ProtectedAdminRoute>
        } />
        
        <Route path="/exam/:examId/add-question" element={
          <ProtectedAdminRoute>
            <Layout>
              <QuestionForm />
            </Layout>
          </ProtectedAdminRoute>
        } />
        
        {/* Admin Exam History route */}
        <Route path="/admin/exam-history" element={
          <ProtectedAdminRoute>
            <Layout>
              <AdminExamHistory />
            </Layout>
          </ProtectedAdminRoute>
        } />
        
        {/* Add route for editing an exam */}
        <Route path="/edit-exam/:examId" element={
          <ProtectedAdminRoute>
            <Layout>
              <EditExam />
            </Layout>
          </ProtectedAdminRoute>
        } />
        
        {/* Forgot Password route */}
        <Route path="/forgot-password" element={<ForgotPassword />} />
        
        {/* Reset Password route */}
        <Route path="/reset-password" element={<ResetPassword />} />
        
        {/* Default redirect to dashboard or home */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
      {shouldShowHeaderFooter && <Footer />}
    </>
  );
}

function App() {
  return (
    <SnackbarProvider maxSnack={3}>
      <Router>
        <LocalizationProvider dateAdapter={AdapterDateFns}>
          <AppContent />
        </LocalizationProvider>
      </Router>
    </SnackbarProvider>
  )
}

export default App

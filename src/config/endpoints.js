const API_BASE_URL  = import.meta.env.VITE_BACKEND_URL

export const Methods = {
    GET : "GET",
    POST: "POST",
    PUT: "PUT",
    DELETE: "DELETE",
    PATCH: "PATCH"
}
export const EndPOINTS = {
    LOGIN :{
        url : `${API_BASE_URL}/api/auth/login`,
        method:Methods.POST
    },
    REGISTER:{
        url : `${API_BASE_URL}/api/auth/register`,
        method : Methods.POST
    },
    // Admin 2FA login endpoints
    ADMIN_LOGIN_INITIATE: {
        url: `${API_BASE_URL}/api/auth/admin/generate-otp`,
        method: Methods.POST
    },
    ADMIN_VERIFY_OTP: {
        url: `${API_BASE_URL}/api/auth/admin/verify-otp`,
        method: Methods.POST
    },
    SEND_ADMIN_OTP: {
        url: `${API_BASE_URL}/api/auth/admin/generate-otp`,
        method: Methods.POST
    },
    CREATEEXAM :{
        url : `${API_BASE_URL}/api/exams`,
        method : Methods.POST
    },
    examFetch :{
        url:`${API_BASE_URL}/api/exams`,
        method:Methods.GET
    },
    pendingExams: {
        url: `${API_BASE_URL}/api/exams/pending`,
        method: Methods.GET
    },
    approvedExams: {
        url: `${API_BASE_URL}/api/exams/approved`,
        method: Methods.GET
    },
    passedExams: {
        url: `${API_BASE_URL}/api/admin/passed-exams`,
        method: Methods.GET
    },
    questionForm:{
        url:`${API_BASE_URL}/api/questions`,
        method:Methods.POST
    },
    examAttendence : (examId) => ({
        url : `${API_BASE_URL}/api/exam-attendance/${examId}/status`,
        method:Methods.GET
    }),
    examAttempts: (examId) => ({
        url: `${API_BASE_URL}/api/exam-attendance/${examId}/attempts`,
        method: Methods.GET
    }),
    questionFetch: (examId) => ({
        url:`${API_BASE_URL}/api/exam-attendance/${examId}/attend`,
        method:Methods.GET
    }),
    answerSubmit : (examId) => ( {
        url:`${API_BASE_URL}/api/exam-attendance/${examId}/submit-answer`,
        method:Methods.POST
    }),
    completeExam: (examId) => ({
        url:`${API_BASE_URL}/api/exam-attendance/${examId}/complete`,
        method:Methods.POST
    }),
    examResult:(examId) => ({
        url:`${API_BASE_URL}/api/exam-attendance/${examId}/result`,
        method:Methods.GET
    }),
    
    // Endpoint to cancel in-progress exam attempts
    cancelInProgressAttempt: (examId) => ({
        url: `${API_BASE_URL}/api/exam-attendance/${examId}/cancel-in-progress`,
        method: Methods.POST
    }),
    
    deleteExam:(examId) =>({
        url:`${API_BASE_URL}/api/exams/${examId}`,
        method:Methods.DELETE
    }),
    examDetails:(id) =>({
        url:`${API_BASE_URL}/api/exams/${id}`,
        method:Methods.GET
    }),
    examQuestions: (examId) => ({
        url: `${API_BASE_URL}/api/exams/${examId}`,
        method: Methods.GET
    }),
    examAttend: (examId, page = 1, limit = 1) => ({
        url: `${API_BASE_URL}/api/exam-attendance/${examId}/attend?page=${page}&limit=${limit}`,
        method: Methods.GET
    }),
    examNewAttempt: (examId) => ({
        url: `${API_BASE_URL}/api/exam-attendance/${examId}/new-attempt`,
        method: Methods.GET
    }),
    examForceNewAttempt: (examId) => ({
        url: `${API_BASE_URL}/api/exam-attendance/${examId}/force-new-attempt`,
        method: Methods.POST
    }),
    examHistory : {
        url:`${API_BASE_URL}/api/admin/exam-history`,
        method:Methods.GET
    },
    examStatics : (examId) => ({
        url:`${API_BASE_URL}/api/admin/${examId}/stats`,
        method:Methods.GET
    }),
    myExams: {
        url: `${API_BASE_URL}/api/exam-attendance/my-exams`,
        method: Methods.GET
    },
    myExamHistory: {
        url: `${API_BASE_URL}/api/exam-attendance/my-exam-history`,
        method: Methods.GET
    },
    examApprove: (examId) => ({
        url: `${EndPOINTS.examFetch.url}/${examId}/approve`,
        method: 'PATCH'
    }),
    examPublish: (examId) => ({
        url: `${API_BASE_URL}/api/exams/${examId}/publish`,
        method: Methods.PATCH
    }),
    examUnpublish: (examId) => ({
        url: `${API_BASE_URL}/api/exams/${examId}/unpublish`,
        method: Methods.PATCH
    }),
    getAllUsers: {
        url: `${API_BASE_URL}/api/users`,
        method: Methods.GET
    },
    getActiveExams: {
        url: `${API_BASE_URL}/api/admin/active-exams`,
        method: Methods.GET
    },
    // Admin exam history endpoint
    adminExamHistory: {
        url: `${API_BASE_URL}/api/exam-attendance/admin/history`,
        method: Methods.GET
    },
    checkExamEligibility: (examId) => ({
        url: `${API_BASE_URL}/api/exam-attendance/${examId}/eligibility`,
        method: Methods.GET
    }),
    updateExam: (examId) => ({
        url: `${API_BASE_URL}/api/exams/${examId}`,
        method: Methods.PUT
    }),
    
    // Security event endpoint
    securityEvent: (examId) => ({
        url: `${API_BASE_URL}/api/exam-attendance/${examId}/security-event`,
        method: 'POST'
    }),
    
    // Role Management Endpoints
    createRole: {
        url: `${API_BASE_URL}/api/roles`,
        method: Methods.POST
    },
    getAllRoles: {
        url: `${API_BASE_URL}/api/roles`,
        method: Methods.GET
    },
    getRoleById: (roleId) => ({
        url: `${API_BASE_URL}/api/roles/${roleId}`,
        method: Methods.GET
    }),
    updateRole: (roleId) => ({
        url: `${API_BASE_URL}/api/roles/${roleId}`,
        method: Methods.PUT
    }),
    deleteRole: (roleId) => ({
        url: `${API_BASE_URL}/api/roles/${roleId}`,
        method: Methods.DELETE
    }),
    assignRole: {
        url: `${API_BASE_URL}/api/roles/assign`,
        method: Methods.POST
    },
    hasRole: {
        url: `${API_BASE_URL}/api/roles/hasRole`,
        method: Methods.GET
    },
    getUserWithRoles: (userId) => ({
        url: `${API_BASE_URL}/api/roles/user/${userId}`,
        method: Methods.GET
    }),
    getAllUsersWithRoles: {
        url: `${API_BASE_URL}/api/roles/users`,
        method: Methods.GET
    },
}

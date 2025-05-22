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
        url: `${API_BASE_URL}/api/exam-attendance/${examId}/complete`,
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
        url: `${API_BASE_URL}/api/exam-attendance/${examId}/new-attempt`,
        method: Methods.GET
    }),
    // attend?page=${page}&limit=${limit}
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
}

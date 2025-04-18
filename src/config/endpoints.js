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
        url : `${API_BASE_URL}/auth/login`,
        method:Methods.POST
    },
    REGISTER:{
        url : `${API_BASE_URL}/auth/register`,
        method : Methods.POST
    },
    CREATEEXAM :{
        url : `${API_BASE_URL}/exams`,
        method : Methods.POST
    },
    examFetch :{
        url:`${API_BASE_URL}/exams`,
        method:Methods.GET
    },
    questionForm:{
        url:`${API_BASE_URL}/questions/`,
        method:Methods.POST
    },
    examAttendence : (examId) => ({
        url : `${API_BASE_URL}/exam-attendance/${examId}/status`,
        method:Methods.GET
    }),
    questionFetch: (examId) => ({
        url:`${API_BASE_URL}/exam-attendance/${examId}/attend`,
        method:Methods.GET
    }),
    answerSubmit : (examId) => ( {
        url:`${API_BASE_URL}/exam-attendance/${examId}/submit-answer`,
        method:Methods.POST
    }),
    completeExam: (examId) => ({
        url:`${API_BASE_URL}/exam-attendance/${examId}/complete`,
        method:Methods.POST
    }),
    examResult:(examId) => ({
        url:`${API_BASE_URL}/exam-attendance/${examId}/result`,
        method:Methods.GET
    }),
    
    deleteExam:(examId) =>({
        url:`${API_BASE_URL}/exams/${examId}`,
        method:Methods.DELETE
    }),
    examDetails:(id) =>({
        url:`${API_BASE_URL}/exams/${id}`,
        method:Methods.GET
    }),
  
}

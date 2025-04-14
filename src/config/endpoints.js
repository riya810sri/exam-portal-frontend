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

    CREATEEXAM :{
        url : `${API_BASE_URL}/api/exams`,
        method : Methods.POST
    }
}
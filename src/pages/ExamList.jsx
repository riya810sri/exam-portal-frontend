import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../config/api";
import { EndPOINTS } from "../config/endpoints";
const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || '';

const ExamList = () => {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate()
  useEffect(() => {
    const fetchExams = async () => {
      try {
        setLoading(true);
        const response = await apiRequest(EndPOINTS.examFetch);
        console.log("Exams Response: ", response.data);
        setExams(response.data || []);
      } catch (error) {
        console.error('Error fetching exams:', error);
        setError('Failed to load exams. Please try again later.');
      } finally {
        setLoading(false);
      }
    };
    fetchExams();
  }, []);
  const handleRedirect = () => {  
    navigate("/admin");  
  };
  return (
    <div className="max-w-4xl mx-auto mt-10">
      <h2 className="text-2xl font-bold mb-4">All Exams</h2>
      {exams.length === 0 ? (

         <div>
         <p>No exams available.</p>
         <button 
           onClick={handleRedirect} 
           className="bg-blue-500 text-white p-2 mt-4 rounded"
         >
           Return to Admin Dashboard
         </button>
       </div>
      ) : (
        <div className="grid gap-4">
          {exams.map((exam) => (
            <div key={exam._id} className="border p-4 rounded-lg shadow-lg">
              <h3 className="text-xl font-bold">{exam.title}</h3>
              <p className="text-gray-600">{exam.description}</p>
              <p className="text-sm text-gray-500">Duration: {exam.duration} minutes</p>
              <Link to={`/exam/${exam._id}`} className="text-blue-500 mt-2 inline-block">
                View Details
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ExamList;

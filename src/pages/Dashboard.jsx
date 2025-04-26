import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import examAttendanceApi from '../api/examAttendanceApi';

const Dashboard = () => {
  const [username, setUsername] = useState('User');
  const [examSummary, setExamSummary] = useState({
    totalExams: 0,
    totalAttempts: 0,
    completedAttempts: 0,
    passedExams: 0
  });
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Get the username from localStorage
    const userData = localStorage.getItem('user');
    if (userData) {
      const user = JSON.parse(userData);
      setUsername(user.username);
    }

    // Fetch exam data
    fetchExamData();
  }, []);

  const fetchExamData = async () => {
    try {
      setLoading(true);
      const data = await examAttendanceApi.getMyExams();
      setExamSummary(data.summary);
      setExams(data.exams);
      setLoading(false);
    } catch (err) {
      console.error("Error fetching exam data:", err);
      setError("Failed to load exam data. Please try again later.");
      setLoading(false);
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Dashboard</h1>
      <h2 className="text-xl mb-6">User Stats: {username}</h2>
      
      {/* Exam Link */}
      <div className="mb-4">
        <Link 
          to="/exam-dashboard" 
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition duration-200 inline-block"
        >
          Exam Dashboard
        </Link>
      </div>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-gray-800 p-4 rounded-lg flex flex-col items-center">
          <h3 className="text-gray-400 mb-2">Total Exams</h3>
          <div className="flex justify-between w-full items-center">
            <span className="text-3xl">{loading ? "..." : examSummary.totalExams}</span>
            <span className="text-2xl text-gray-600">📚</span>
          </div>
        </div>
        
        <div className="bg-gray-800 p-4 rounded-lg flex flex-col items-center">
          <h3 className="text-gray-400 mb-2">Total Attempts</h3>
          <div className="flex justify-between w-full items-center">
            <span className="text-3xl">{loading ? "..." : examSummary.totalAttempts}</span>
            <span className="text-2xl text-gray-600">📖</span>
          </div>
        </div>
        
        <div className="bg-gray-800 p-4 rounded-lg flex flex-col items-center">
          <h3 className="text-gray-400 mb-2">Completed Attempts</h3>
          <div className="flex justify-between w-full items-center">
            <span className="text-3xl">{loading ? "..." : examSummary.completedAttempts}</span>
            <span className="text-2xl text-gray-600">✅</span>
          </div>
        </div>
        
        <div className="bg-gray-800 p-4 rounded-lg flex flex-col items-center">
          <h3 className="text-gray-400 mb-2">Passed Exams</h3>
          <div className="flex justify-between w-full items-center">
            <span className="text-3xl">{loading ? "..." : examSummary.passedExams}</span>
            <span className="text-2xl text-gray-600">🏆</span>
          </div>
        </div>
      </div>
      
      {/* Available Exams Section */}
      <div className="mt-8">
        <h2 className="text-xl font-bold mb-4">Your Exams</h2>
        
        {loading ? (
          <div className="text-center py-8">Loading exams...</div>
        ) : error ? (
          <div className="text-red-500 text-center py-8">{error}</div>
        ) : exams.length === 0 ? (
          <div className="text-center py-8 bg-gray-800 rounded-lg">No exams available.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {exams.map((exam) => (
              <div key={exam.examId} className="bg-gray-800 rounded-lg overflow-hidden shadow-lg">
                <div className="p-5">
                  <h3 className="text-lg font-bold mb-2">{exam.examTitle}</h3>
                  <p className="text-gray-400 mb-4">{exam.examDescription || 'No description available'}</p>
                  
                  <div className="mb-4">
                    <span className="text-sm font-medium text-gray-300">Attempts: {exam.attempts.length}</span>
                  </div>
                  
                  {/* Last attempt status */}
                  {exam.attempts.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-sm font-medium mb-1">Last Attempt:</h4>
                      <div className="flex items-center">
                        <div className={`w-3 h-3 rounded-full mr-2 ${
                          exam.attempts[0].status === 'COMPLETED' 
                            ? exam.attempts[0].passed ? 'bg-green-500' : 'bg-red-500'
                            : 'bg-yellow-500'
                        }`}></div>
                        <span className="text-sm">
                          {exam.attempts[0].status === 'COMPLETED' 
                            ? exam.attempts[0].passed ? 'Passed' : 'Failed' 
                            : 'In Progress'}
                        </span>
                      </div>
                      {exam.attempts[0].status === 'COMPLETED' && (
                        <div className="mt-1 text-sm">
                          Score: {exam.attempts[0].score}/{exam.attempts[0].totalQuestions} ({exam.attempts[0].percentage}%)
                        </div>
                      )}
                    </div>
                  )}
                  
                  <div className="mt-4 flex space-x-2">
                    <Link
                      to={`/exam-details/${exam.examId}`}
                      className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 transition"
                    >
                      View Details
                    </Link>
                    <Link
                      to={`/attend-exam/${exam.examId}`}
                      className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700 transition"
                    >
                      Take Exam
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
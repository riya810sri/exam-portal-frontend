import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import examAttendanceApi from '../api/examAttendanceApi';

const MyExams = () => {
  const navigate = useNavigate();
  const [examHistory, setExamHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('completed');

  useEffect(() => {
    console.log('MyExam - Component loaded, fetching exam history...');
    fetchExamHistory();
  }, []);

  const fetchExamHistory = async () => {
    try {
      setLoading(true);
      const sessionId = localStorage.getItem('sessionId');
      
      if (!sessionId) {
        setError('You need to be logged in to view your exam history');
        setLoading(false);
        return;
      }
      
      console.log('MyExam - Making API request for exam history using examAttendanceApi');
      
      const data = await examAttendanceApi.getMyExamHistory(sessionId);
      console.log('MyExam - API response received:', data);
      
      if (data) {
        setExamHistory(data);
        console.log('MyExam - Exam history set successfully:', data);
      } else {
        setError('No exam history found.');
        console.warn('MyExam - No exam history found for the user.');
      } 
    }
    catch (err) {
      console.error('MyExam - Error fetching exam history:', err);
      setError('Failed to fetch exam history. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">
      {/* UI rendering for exam history, loading, and error states */}
      {loading ? (
        <div>Loading...</div>
      ) : error ? (
        <div className="text-red-500">{error}</div>
      ) : (
        <div>
          <h2 className="text-xl font-bold mb-4">My Exam History</h2>
          {!examHistory ? (
            <div>No exam history found.</div>
          ) : (
            <ul>
              {examHistory.data.exams.map((exam, idx) => (
                <li key={idx} className="mb-2 p-2 border rounded">
                  <div>Exam Name: {exam.title}</div>
                  {/* Add more exam details as needed */}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export default MyExams;
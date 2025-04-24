import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { apiRequest } from '../config/api';
import { EndPOINTS } from '../config/endpoints';
const ExamHistory = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchExamHistory = async () => {
        const sessionId = localStorage.getItem('sessionId');
      try {
        const res = await apiRequest(EndPOINTS.examHistory,{
             headers: { Authorization: sessionId }
        });
        console.log("Exam his",res);
        
        setHistory(res);
      } catch (error) {
        console.error('Error fetching exam history:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchExamHistory();
  }, []);

  if (loading) return <p>Loading...</p>;

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-4">Exam History</h2>
      <table className="w-full border border-gray-900">
        <thead>
          <tr className="bg-gray-900">
            <th className="p-2 border">Username</th>
            <th className="p-2 border">Exam Name</th>
            <th className="p-2 border">Score</th>
            <th className="p-2 border">Date</th>
          </tr>
        </thead>
        <tbody>
          {history.map((record, idx) => (
            <tr key={idx}>
              <td className="p-2 border">{record.username}</td>
              <td className="p-2 border">{record.examTitle}</td>
              <td className="p-2 border">{record.score}</td>
              <td className="p-2 border">{new Date(record.date).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ExamHistory;

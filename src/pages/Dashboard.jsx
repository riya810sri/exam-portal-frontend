import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import examAttendanceApi from '../api/examAttendanceApi';
import { apiRequest } from '../config/api';
import { EndPOINTS } from '../config/endpoints';

const Dashboard = () => {
  const [username, setUsername] = useState('User');
  const [examSummary, setExamSummary] = useState({
    totalExams: 0,
    totalAttempts: 0,
    completedAttempts: 0,
    passedExams: 0
  });
  const [exams, setExams] = useState([]);
  const [allAvailableExams, setAllAvailableExams] = useState([]);
  const [combinedExams, setCombinedExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Get the username from localStorage
    const userData = localStorage.getItem('user');
    if (userData) {
      const user = JSON.parse(userData);
      setUsername(user.username || user.name || 'User');
    }

    // Fetch exam data
    fetchExamData();
  }, []);

  const fetchExamData = async () => {
    try {
      setLoading(true);
      setError(null);
      const sessionId = localStorage.getItem('sessionId');
      if (!sessionId) {
        throw new Error('No authentication token found. Please login again.');
      }
      
      // Fetch user's exam history and attempted exams
      const data = await examAttendanceApi.getMyExamHistory(sessionId);
      const data2 = await examAttendanceApi.getMyExams(sessionId);
      
      // Fetch all available exams
      const allExamsResponse = await apiRequest(
        EndPOINTS.examFetch,
        null,
        {
          headers: {
            Authorization: sessionId
          }
        }
      );
      
      console.log("Dashboard data received:", data);
      console.log("My exams data:", data2);
      console.log("All available exams:", allExamsResponse);
      console.log("Exam history exams:", Array.isArray(data.exams) ? data.exams : []);
      
      if (data && typeof data === 'object') {
        // Handle different response structures
        if (data.summary) {
          setExamSummary(data.summary);
        } else {
          // Create a summary from the exams array if no summary is provided
          const examsList = Array.isArray(data.exams) ? data.exams : [];
          const summaryData = {
            totalExams: examsList.length,
            totalAttempts: examsList.reduce((sum, exam) => sum + (Array.isArray(exam.attempts) ? exam.attempts.length : 0), 0),
            completedAttempts: examsList.reduce((sum, exam) => sum + (Array.isArray(exam.attempts) ? exam.attempts.filter(a => a.status === 'COMPLETED').length : 0), 0),
            passedExams: examsList.reduce((sum, exam) => sum + (Array.isArray(exam.attempts) ? (exam.attempts.some(a => a.passed === true) ? 1 : 0) : 0), 0)
          };
          setExamSummary(summaryData);
        }
        
        const userAttemptedExams = Array.isArray(data2.exams) ? data2.exams : [];
        const examHistoryExams = Array.isArray(data.exams) ? data.exams : [];
        const allAvailableExams = Array.isArray(allExamsResponse.exams) ? allExamsResponse.exams : 
                                  Array.isArray(allExamsResponse) ? allExamsResponse : [];
        
        setExams(userAttemptedExams);
        setAllAvailableExams(allAvailableExams);
        
        // Combine and merge exams - prioritize user's attempted exams with their attempt data
        const combinedExamsMap = new Map();
        
        // First add all user's attempted exams (with attempt history)
        userAttemptedExams.forEach(exam => {
          const examId = exam._id || exam.examId;
          combinedExamsMap.set(examId, {
            ...exam,
            hasAttempts: true,
            attemptData: exam.attempts || []
          });
        });
        
        // Then add exams from exam history (these might have additional attempt data)
        examHistoryExams.forEach(exam => {
          const examId = exam._id || exam.examId;
          if (combinedExamsMap.has(examId)) {
            // Merge attempt data if exam already exists
            const existing = combinedExamsMap.get(examId);
            const allAttempts = [...(existing.attempts || []), ...(exam.attempts || [])];
            // Remove duplicates based on attempt ID or timestamp
            const uniqueAttempts = allAttempts.filter((attempt, index, self) => 
              index === self.findIndex(a => 
                (a._id && a._id === attempt._id) || 
                (a.submittedAt && a.submittedAt === attempt.submittedAt)
              )
            );
            combinedExamsMap.set(examId, {
              ...existing,
              attempts: uniqueAttempts,
              attemptData: uniqueAttempts
            });
          } else {
            // Add new exam from history
            combinedExamsMap.set(examId, {
              ...exam,
              hasAttempts: Array.isArray(exam.attempts) && exam.attempts.length > 0,
              attemptData: exam.attempts || []
            });
          }
        });
        
        // Then add available exams that user hasn't attempted yet
        allAvailableExams.forEach(exam => {
          const examId = exam._id || exam.examId;
          if (!combinedExamsMap.has(examId)) {
            combinedExamsMap.set(examId, {
              ...exam,
              hasAttempts: false,
              attempts: [],
              attemptData: []
            });
          }
        });
        
        const combinedExamsList = Array.from(combinedExamsMap.values());
        setCombinedExams(combinedExamsList);
        
        console.log("Combined exams list:", combinedExamsList);
      } else {
        console.warn("Unexpected data format:", data);
        throw new Error('Received unexpected data format from server');
      }
      
      setLoading(false);
    } catch (err) {
      console.error("Error fetching exam data:", err);
      setError(err.message || "Failed to load exam data. Please try again later.");
      setLoading(false);
    }
  };

  // Helper function to check if exam is passed
  const isExamPassed = (exam) => {
    if (!Array.isArray(exam.attempts) || exam.attempts.length === 0) {
      return false;
    }
    
    const hasPassed = exam.attempts.some(attempt => {
      console.log(`Checking attempt for exam ${exam.title || exam.examTitle}:`, {
        attempt,
        passed: attempt.passed,
        score: attempt.score,
        totalQuestions: attempt.totalQuestions,
        percentage: attempt.percentage,
        status: attempt.status,
        result: attempt.result
      });
      
      // Check multiple ways an exam can be marked as passed
      if (attempt.passed === true) {
        console.log(`✅ Exam passed via 'passed' property`);
        return true;
      }
      
      // Check if score indicates passing (assuming 100% or high percentage)
      if (attempt.score && attempt.totalQuestions) {
        const percentage = (attempt.score / attempt.totalQuestions) * 100;
        console.log(`Calculated percentage: ${percentage}%`);
        if (percentage === 100 || percentage >= 80) { // You can adjust this threshold
          console.log(`✅ Exam passed via score calculation: ${percentage}%`);
          return true;
        }
      }
      
      // Check if percentage field directly indicates passing
      if (attempt.percentage && (attempt.percentage === 100 || attempt.percentage >= 80)) {
        console.log(`✅ Exam passed via percentage field: ${attempt.percentage}%`);
        return true;
      }
      
      // Check if status indicates passed
      if (attempt.status === 'PASSED' || attempt.result === 'PASSED') {
        console.log(`✅ Exam passed via status/result: ${attempt.status || attempt.result}`);
        return true;
      }
      
      console.log(`❌ Attempt did not meet passing criteria`);
      return false;
    });
    
    console.log(`Final result for exam ${exam.title || exam.examTitle}: ${hasPassed ? 'PASSED' : 'NOT PASSED'}`);
    return hasPassed;
  };

  // Helper function to get best score for passed exams
  const getBestPassedAttempt = (exam) => {
    const passedAttempts = exam.attempts.filter(attempt => attempt.passed === true);
    if (passedAttempts.length === 0) return null;
    return passedAttempts.reduce((best, current) => 
      (current.score > best.score) ? current : best, passedAttempts[0]
    );
  };

  // Helper function to check if exam has any attempts
  const hasAttempts = (exam) => {
    return exam.hasAttempts && Array.isArray(exam.attempts) && exam.attempts.length > 0;
  };

  // Helper function to get exam status
  const getExamStatus = (exam) => {
    console.log(`Getting status for exam: ${exam.title || exam.examTitle}`, {
      attempts: exam.attempts,
      hasAttempts: hasAttempts(exam),
      isExamPassed: isExamPassed(exam)
    });
    
    if (!hasAttempts(exam)) {
      return { status: 'not-attempted', label: 'Not Attempted', color: 'bg-gray-500' };
    }
    
    // First check if exam is passed (highest priority)
    if (isExamPassed(exam)) {
      console.log(`Exam ${exam.title || exam.examTitle} is PASSED`);
      return { status: 'passed', label: 'Passed', color: 'bg-green-500' };
    }
    
    // Check for in-progress attempts
    const hasInProgress = exam.attempts.some(attempt => attempt.status !== 'COMPLETED');
    if (hasInProgress) {
      console.log(`Exam ${exam.title || exam.examTitle} has IN PROGRESS attempts`);
      return { status: 'in-progress', label: 'In Progress', color: 'bg-yellow-500' };
    }
    
    // If has attempts but not passed and all completed, then failed
    const hasCompleted = exam.attempts.some(attempt => attempt.status === 'COMPLETED');
    if (hasCompleted) {
      console.log(`Exam ${exam.title || exam.examTitle} is FAILED (completed but not passed)`);
      return { status: 'failed', label: 'Failed', color: 'bg-red-500' };
    }
    
    console.log(`Exam ${exam.title || exam.examTitle} defaulting to IN PROGRESS`);
    return { status: 'in-progress', label: 'In Progress', color: 'bg-yellow-500' };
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
          <h3 className="text-gray-400 mb-2">Total Available</h3>
          <div className="flex justify-between w-full items-center">
            <span className="text-3xl">{loading ? "..." : combinedExams.length}</span>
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
          <h3 className="text-gray-400 mb-2">Completed Exams</h3>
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
      
      {/* All Exams Section */}
      <div className="mt-8">
        <h2 className="text-xl font-bold mb-4">Your Exams</h2>
        
        {loading ? (
          <div className="text-center py-8">Loading exams...</div>
        ) : error ? (
          <div className="text-red-500 text-center py-8">{error}</div>
        ) : combinedExams.length === 0 ? (
          <div className="text-center py-8 bg-gray-800 rounded-lg">No exams available.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {combinedExams.map((exam) => {
              const isPassed = isExamPassed(exam);
              const bestPassedAttempt = isPassed ? getBestPassedAttempt(exam) : null;
              const examStatus = getExamStatus(exam);
              
              return (
                <div 
                  key={exam._id || exam.examId} 
                  className={`rounded-lg overflow-hidden shadow-lg ${
                    isPassed 
                      ? 'bg-gradient-to-br from-green-800 to-green-900 border border-green-600' 
                      : examStatus.status === 'not-attempted'
                      ? 'bg-gradient-to-br from-blue-800 to-blue-900 border border-blue-600'
                      : 'bg-gray-800'
                  }`}
                >
                  <div className="p-5">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center">
                        {isPassed && <span className="text-2xl mr-2">🏆</span>}
                        {examStatus.status === 'not-attempted' && <span className="text-2xl mr-2">📚</span>}
                        <h3 className="text-lg font-bold">{exam.title || exam.examTitle}</h3>
                      </div>
                      <div className={`w-3 h-3 rounded-full ${examStatus.color}`}></div>
                    </div>
                    
                    <p className={`mb-4 ${
                      isPassed ? 'text-green-100' : 
                      examStatus.status === 'not-attempted' ? 'text-blue-100' : 
                      'text-gray-400'
                    }`}>
                      {exam.description || exam.examDescription || 'No description available'}
                    </p>
                    
                    {/* Status indicator */}
                    <div className="mb-3">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        examStatus.status === 'passed' ? 'bg-green-100 text-green-800' :
                        examStatus.status === 'failed' ? 'bg-red-100 text-red-800' :
                        examStatus.status === 'in-progress' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {examStatus.label}
                      </span>
                    </div>
                    
                    {/* Show best score for passed exams */}
                    {isPassed && bestPassedAttempt && (
                      <div className="bg-green-700 rounded p-3 mb-3">
                        <h4 className="text-sm font-medium mb-2 text-green-100">Best Score:</h4>
                        <div className="flex items-center justify-between">
                          <span className="text-lg font-bold text-white">
                            {bestPassedAttempt.score}/{bestPassedAttempt.totalQuestions}
                          </span>
                          <span className="text-lg font-bold text-green-200">
                            {bestPassedAttempt.percentage || Math.round((bestPassedAttempt.score / bestPassedAttempt.totalQuestions) * 100)}%
                          </span>
                        </div>
                        <div className="text-xs text-green-200 mt-1">
                          Passed on: {new Date(bestPassedAttempt.submittedAt || bestPassedAttempt.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    )}
                    
                    {/* Attempt information */}
                    {hasAttempts(exam) ? (
                      <div className="mb-4">
                        <span className={`text-sm font-medium ${
                          isPassed ? 'text-green-200' : 
                          examStatus.status === 'not-attempted' ? 'text-blue-200' : 
                          'text-gray-300'
                        }`}>
                          Attempts: {exam.attempts.length}
                          {isPassed && ` | Passed: ${exam.attempts.filter(a => a.passed).length}`}
                        </span>
                        
                        {/* Last attempt status */}
                        <div className="mt-2">
                          <h4 className={`text-sm font-medium mb-1 ${
                            isPassed ? 'text-green-200' : 'text-gray-300'
                          }`}>
                            Last Attempt:
                          </h4>
                          <div className="flex items-center">
                            <div className={`w-3 h-3 rounded-full mr-2 ${
                              isPassed ? 'bg-green-500' : 
                              exam.attempts[0].status === 'COMPLETED' 
                                ? 'bg-red-500'
                                : 'bg-yellow-500'
                            }`}></div>
                            <span className="text-sm">
                              {isPassed ? 'Passed' :
                               exam.attempts[0].status === 'COMPLETED' 
                                ? 'Failed' 
                                : 'In Progress'}
                            </span>
                          </div>
                          {exam.attempts[0].status === 'COMPLETED' && (
                            <div className={`mt-1 text-sm ${isPassed ? 'text-green-200' : 'text-gray-400'}`}>
                              Score: {exam.attempts[0].score}/{exam.attempts[0].totalQuestions} 
                              ({exam.attempts[0].percentage || 
                                Math.round((exam.attempts[0].score / exam.attempts[0].totalQuestions) * 100)}%)
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="mb-4">
                        <span className="text-sm font-medium text-blue-200">
                          No attempts yet - Ready to start!
                        </span>
                      </div>
                    )}
                    
                    <div className="mt-4">
                      {/* Only show exam button if exam is not passed and not completed with failed status */}
                      {!isPassed && examStatus.status !== 'failed' && (
                        <Link
                          to={`/attend-exam/${exam._id || exam.examId}`}
                          className={`px-3 py-1 rounded text-sm transition ${
                            examStatus.status === 'not-attempted' 
                              ? 'bg-blue-600 text-white hover:bg-blue-700'
                              : 'bg-green-600 text-white hover:bg-green-700'
                          }`}
                        >
                          {examStatus.status === 'not-attempted' ? 'Start Exam' : 'Take Exam Again'}
                        </Link>
                      )}
                      
                      {/* Show status message for passed or failed exams */}
                      {isPassed && (
                        <div className="text-green-300 text-sm font-medium">
                          ✅ Exam completed successfully!
                        </div>
                      )}
                      
                      {examStatus.status === 'failed' && (
                        <div className="text-red-300 text-sm font-medium">
                          ❌ Exam attempts completed
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;

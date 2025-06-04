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
  const [basicDataLoaded, setBasicDataLoaded] = useState(false);

  useEffect(() => {
    // Get the username from localStorage
    const userData = localStorage.getItem('user');
    if (userData) {
      const user = JSON.parse(userData);
      setUsername(user.username || user.name || 'User');
    }

    // Only fetch basic user data on initial load
    fetchBasicUserData();
  }, []);

  const fetchBasicUserData = async () => {
    try {
      setLoading(true);
      setError(null);
      const sessionId = localStorage.getItem('sessionId');
      if (!sessionId) {
        throw new Error('No authentication token found. Please login again.');
      }
      
      console.log('Dashboard - Loading basic user data only');
      
      // Set initial summary to show loading state
      setExamSummary({
        totalExams: 0,
        totalAttempts: 0,
        completedAttempts: 0,
        passedExams: 0
      });
      
      setBasicDataLoaded(true);
      setLoading(false);
      console.log('Dashboard - Basic data loaded successfully');
    } catch (err) {
      console.error("Error fetching basic user data:", err);
      setError(err.message || "Failed to load user data. Please try again later.");
      setLoading(false);
    }
  };

  const fetchExamData = async () => {
    try {
      setLoading(true);
      setError(null);
      const sessionId = localStorage.getItem('sessionId');
      if (!sessionId) {
        throw new Error('No authentication token found. Please login again.');
      }
      
      console.log('Dashboard - Loading detailed exam data (LAZY LOADING)');
      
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
      
      console.log("Dashboard - Detailed data received:", data);
      console.log("My exams data:", data2);
      console.log("All available exams:", allExamsResponse);
      console.log("Exam history exams:", Array.isArray(data.exams) ? data.exams : []);
      
      if (data && typeof data === 'object') {
        // Handle different response structures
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
          console.log(`Dashboard - Processing user attempted exam "${exam.title}":`, {
            examId,
            userStatus: exam.userStatus,
            attempts: exam.attempts
          });
          combinedExamsMap.set(examId, {
            ...exam,
            hasAttempts: true,
            attemptData: exam.attempts || [],
            // Preserve userStatus data from user's attempted exams
            userStatus: exam.userStatus || {}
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
            console.log(`Dashboard - Merging exam history for "${exam.title}":`, {
              existingUserStatus: existing.userStatus,
              historyUserStatus: exam.userStatus
            });
            combinedExamsMap.set(examId, {
              ...existing,
              attempts: uniqueAttempts,
              attemptData: uniqueAttempts,
              // Merge userStatus data, prioritizing existing (from user's attempted exams)
              userStatus: {
                ...exam.userStatus,
                ...existing.userStatus
              }
            });
          } else {
            // Add new exam from history
            console.log(`Dashboard - Adding exam from history "${exam.title}":`, {
              examId,
              userStatus: exam.userStatus
            });
            combinedExamsMap.set(examId, {
              ...exam,
              hasAttempts: Array.isArray(exam.attempts) && exam.attempts.length > 0,
              attemptData: exam.attempts || [],
              // Preserve userStatus from exam history
              userStatus: exam.userStatus || {}
            });
          }
        });
        
        // Then add available exams that user hasn't attempted yet
        allAvailableExams.forEach(exam => {
          const examId = exam._id || exam.examId;
          if (!combinedExamsMap.has(examId)) {
            console.log(`Dashboard - Adding available exam "${exam.title}":`, {
              examId,
              userStatus: exam.userStatus
            });
            combinedExamsMap.set(examId, {
              ...exam,
              hasAttempts: false,
              attempts: [],
              attemptData: [],
              // Preserve userStatus from available exams
              userStatus: exam.userStatus || {}
            });
          }
        });
        
        const combinedExamsList = Array.from(combinedExamsMap.values());
        setCombinedExams(combinedExamsList);
        
        // Calculate summary statistics from combined exams data
        if (data.summary) {
          console.log('Dashboard - Using summary from API:', data.summary);
          setExamSummary(data.summary);
        } else {
          const totalAttempts = combinedExamsList.reduce((sum, exam) => {
            const userStatus = exam.userStatus || {};
            const attemptCount = userStatus.attemptCount || 0;
            console.log(`📊 Exam "${exam.title}" - Attempts: ${attemptCount}`);
            return sum + attemptCount;
          }, 0);
          
          const completedAttempts = combinedExamsList.filter(exam => {
            const userStatus = exam.userStatus || {};
            const hasAttempts = (userStatus.attemptCount || 0) > 0;
            console.log(`📊 Exam "${exam.title}" - Has attempts: ${hasAttempts}`);
            return hasAttempts;
          }).length;
          
          const passedExams = combinedExamsList.filter(exam => {
            const userStatus = exam.userStatus || {};
            const bestPercentage = parseFloat(userStatus.bestPercentage || 0);
            const passingScore = exam.passingScore || 60;
            const hasPassed = bestPercentage >= passingScore || isExamPassed(exam);
            console.log(`📊 Exam "${exam.title}" - Best: ${bestPercentage}%, Passing: ${passingScore}%, Passed: ${hasPassed}`);
            return hasPassed;
          }).length;
          
          const calculatedSummary = {
            totalExams: combinedExamsList.length,
            totalAttempts: totalAttempts,
            completedAttempts: completedAttempts,
            passedExams: passedExams
          };
          
          console.log('Dashboard - Final calculated summary:', calculatedSummary);
          setExamSummary(calculatedSummary);
        }
        
        console.log("Dashboard - Combined exams list:", combinedExamsList);
        console.log("Dashboard - Detailed data loading completed successfully!");
      } else {
        console.warn("Unexpected data format:", data);
        throw new Error('Received unexpected data format from server');
      }
      
      setLoading(false);
    } catch (err) {
      console.error("Dashboard - Error fetching detailed exam data:", err);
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
    const userStatus = exam.userStatus || {};
    const attemptCount = userStatus.attemptCount || (Array.isArray(exam.attempts) ? exam.attempts.length : 0);
    const hasAttemptData = hasAttempts(exam);
    const examPassed = isExamPassed(exam);
    
    console.log(`🔍 DEBUGGING getExamStatus for exam: "${exam.title || exam.examTitle}"`, {
      examId: exam._id || exam.examId,
      userStatus,
      attemptCount,
      hasAttemptData,
      examPassed,
      attempts: exam.attempts,
      attemptsLength: Array.isArray(exam.attempts) ? exam.attempts.length : 'not array',
      hasAttemptsProperty: exam.hasAttempts
    });
    
    // FIXED: Check if user has never attempted the exam more accurately
    // Only return "not-attempted" if BOTH conditions are true:
    // 1. No attempts recorded in userStatus.attemptCount
    // 2. No attempts in exam.attempts array
    // 3. hasAttempts property is false
    const hasNoAttempts = attemptCount === 0 && !hasAttemptData && (!Array.isArray(exam.attempts) || exam.attempts.length === 0);
    
    console.log(`🔍 Attempt check for "${exam.title}":`, {
      attemptCount,
      hasAttemptData,
      attemptsArrayLength: Array.isArray(exam.attempts) ? exam.attempts.length : 'not array',
      hasNoAttempts
    });
    
    if (hasNoAttempts) {
      console.log(`✅ Exam "${exam.title}" status: NOT ATTEMPTED`);
      return { status: 'not-attempted', label: 'Not Attempted', color: 'bg-gray-500' };
    }
    
    // First check if exam is passed (highest priority)
    if (examPassed) {
      console.log(`✅ Exam "${exam.title}" status: PASSED`);
      return { status: 'passed', label: 'Passed', color: 'bg-green-500' };
    }
    
    // Check for in-progress attempts
    const isInProgress = userStatus.inProgress || (exam.attempts && exam.attempts.some(attempt => attempt.status !== 'COMPLETED'));
    if (isInProgress) {
      console.log(`✅ Exam "${exam.title}" status: IN PROGRESS`);
      return { status: 'in-progress', label: 'In Progress', color: 'bg-yellow-500' };
    }
    
    // If has attempts but not passed and all completed, then failed
    const hasCompleted = exam.attempts && exam.attempts.some(attempt => attempt.status === 'COMPLETED');
    if (hasCompleted || attemptCount > 0) {
      console.log(`✅ Exam "${exam.title}" status: FAILED (completed but not passed)`);
      return { status: 'failed', label: 'Failed', color: 'bg-red-500' };
    }
    
    // Default case - if we have attempts but none of the above conditions met
    console.log(`✅ Exam "${exam.title}" status: defaulting to IN PROGRESS`);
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
            <span className="text-3xl">{combinedExams.length > 0 ? combinedExams.length : "--"}</span>
            <span className="text-2xl text-gray-600">📚</span>
          </div>
          {combinedExams.length === 0 && (
            <span className="text-xs text-gray-500 mt-1">Load data to see</span>
          )}
        </div>
        
        <div className="bg-gray-800 p-4 rounded-lg flex flex-col items-center">
          <h3 className="text-gray-400 mb-2">Total Attempts</h3>
          <div className="flex justify-between w-full items-center">
            <span className="text-3xl">{combinedExams.length > 0 ? examSummary.totalAttempts : "--"}</span>
            <span className="text-2xl text-gray-600">📖</span>
          </div>
          {combinedExams.length === 0 && (
            <span className="text-xs text-gray-500 mt-1">Load data to see</span>
          )}
        </div>
        
        <div className="bg-gray-800 p-4 rounded-lg flex flex-col items-center">
          <h3 className="text-gray-400 mb-2">Completed Exams</h3>
          <div className="flex justify-between w-full items-center">
            <span className="text-3xl">{combinedExams.length > 0 ? examSummary.completedAttempts : "--"}</span>
            <span className="text-2xl text-gray-600">✅</span>
          </div>
          {combinedExams.length === 0 && (
            <span className="text-xs text-gray-500 mt-1">Load data to see</span>
          )}
        </div>
        
        <div className="bg-gray-800 p-4 rounded-lg flex flex-col items-center">
          <h3 className="text-gray-400 mb-2">Passed Exams</h3>
          <div className="flex justify-between w-full items-center">
            <span className="text-3xl">{combinedExams.length > 0 ? examSummary.passedExams : "--"}</span>
            <span className="text-2xl text-gray-600">🏆</span>
          </div>
          {combinedExams.length === 0 && (
            <span className="text-xs text-gray-500 mt-1">Load data to see</span>
          )}
        </div>
      </div>
      
      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Link 
          to="/my-exam"
          className="bg-blue-600 hover:bg-blue-700 text-white p-6 rounded-lg text-center transition duration-200"
        >
          <div className="text-2xl mb-2">📚</div>
          <div className="font-bold text-lg">My Exams</div>
          <div className="text-sm opacity-90">View your attempted exams</div>
        </Link>
        
        <Link 
          to="/all-exam"
          className="bg-green-600 hover:bg-green-700 text-white p-6 rounded-lg text-center transition duration-200"
        >
          <div className="text-2xl mb-2">🎯</div>
          <div className="font-bold text-lg">All Exams</div>
          <div className="text-sm opacity-90">Browse available exams</div>
        </Link>
        
        <Link 
          to="/exam-history"
          className="bg-purple-600 hover:bg-purple-700 text-white p-6 rounded-lg text-center transition duration-200"
        >
          <div className="text-2xl mb-2">📊</div>
          <div className="font-bold text-lg">Exam History</div>
          <div className="text-sm opacity-90">View detailed results</div>
        </Link>
      </div>

      {/* All Exams Section - Only show if detailed data is loaded */}
      <div className="mt-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Your Exams</h2>
          {!basicDataLoaded ? (
            <div className="text-gray-400">Loading...</div>
          ) : combinedExams.length === 0 ? (
            <button
              onClick={fetchExamData}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition duration-200"
            >
              Load Detailed Data
            </button>
          ) : (
            <button
              onClick={fetchExamData}
              className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md transition duration-200"
            >
              Refresh Data
            </button>
          )}
        </div>
        
        {loading && combinedExams.length === 0 ? (
          <div className="text-center py-8">Loading exams...</div>
        ) : error ? (
          <div className="text-red-500 text-center py-8">{error}</div>
        ) : combinedExams.length === 0 ? (
          <div className="text-center py-8 bg-gray-800 rounded-lg">
            <p className="mb-4">No detailed exam data loaded yet.</p>
            <p className="text-sm text-gray-400">Click "Load Detailed Data" to see your exams here, or use the quick action buttons above.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {combinedExams.map((exam) => {
              const isPassed = isExamPassed(exam);
              const bestPassedAttempt = isPassed ? getBestPassedAttempt(exam) : null;
              const examStatus = getExamStatus(exam);
              
              // Extract userStatus data for enhanced display
              const userStatus = exam.userStatus || {};
              const isInProgress = userStatus.inProgress || false;
              const bestScore = userStatus.bestScore || (bestPassedAttempt?.score);
              const bestPercentage = userStatus.bestPercentage || (bestPassedAttempt?.percentage);
              const attemptCount = userStatus.attemptCount || (Array.isArray(exam.attempts) ? exam.attempts.length : 0);
              const maxAttempts = userStatus.maxAttempts || exam.maxAttempts || 3; // Use userStatus maxAttempts if available
              const canAttempt = userStatus.canAttempt !== false;
              const remainingAttempts = userStatus.remainingAttempts || (canAttempt ? Math.max(0, maxAttempts - attemptCount) : 0);
              
              // Debug log to verify userStatus data
              console.log(`Dashboard - Exam "${exam.title}" userStatus data:`, {
                userStatus,
                isInProgress,
                bestScore,
                bestPercentage,
                attemptCount,
                canAttempt,
                remainingAttempts,
                examId: exam._id || exam.examId
              });

              return (
                <div 
                  key={exam._id || exam.examId} 
                  className={`rounded-lg overflow-hidden shadow-lg ${
                    isPassed 
                      ? 'bg-gradient-to-br from-green-800 to-green-900 border border-green-600' 
                      : examStatus.status === 'not-attempted'
                      ? 'bg-gradient-to-br from-blue-800 to-blue-900 border border-blue-600'
                      : examStatus.status === 'in-progress'
                      ? 'bg-gradient-to-br from-yellow-800 to-yellow-900 border border-yellow-600'
                      : 'bg-gray-800'
                  }`}
                >
                  <div className="p-5">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center">
                        {isPassed && <span className="text-2xl mr-2">🏆</span>}
                        {isInProgress && <span className="text-2xl mr-2">⏳</span>}
                        {examStatus.status === 'not-attempted' && <span className="text-2xl mr-2">📚</span>}
                        {examStatus.status === 'failed' && <span className="text-2xl mr-2">❌</span>}
                        <h3 className="text-lg font-bold">{exam.title || exam.examTitle}</h3>
                      </div>
                      <div className={`w-3 h-3 rounded-full ${examStatus.color}`}></div>
                    </div>
                    
                    <p className={`mb-4 text-sm ${
                      isPassed ? 'text-green-100' : 
                      examStatus.status === 'not-attempted' ? 'text-blue-100' : 
                      examStatus.status === 'in-progress' ? 'text-yellow-100' :
                      'text-gray-400'
                    }`}>
                      {exam.description || exam.examDescription || 'No description available'}
                    </p>
                    
                    {/* Enhanced Status indicators with userStatus data */}
                    <div className="mb-3 flex flex-wrap gap-2">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        examStatus.status === 'passed' ? 'bg-green-100 text-green-800' :
                        examStatus.status === 'failed' ? 'bg-red-100 text-red-800' :
                        examStatus.status === 'in-progress' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {examStatus.label}
                      </span>
                      
                      {/* Show attempt count if user has attempted */}
                      {attemptCount > 0 && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          Attempts: {attemptCount}/{maxAttempts}
                        </span>
                      )}
                      
                      {/* Show remaining attempts if applicable */}
                      {canAttempt && remainingAttempts > 0 && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {remainingAttempts} left
                        </span>
                      )}
                    </div>
                    
                    {/* Enhanced Score Display with userStatus data */}
                    {(bestScore > 0 || bestPercentage > 0) && (
                      <div className={`rounded p-3 mb-3 ${
                        isPassed ? 'bg-green-700' : 'bg-gray-700'
                      }`}>
                        <h4 className={`text-sm font-medium mb-2 ${
                          isPassed ? 'text-green-100' : 'text-gray-100'
                        }`}>
                          Best Score:
                        </h4>
                        <div className="flex items-center justify-between">
                          {bestScore !== undefined && (
                            <span className="text-lg font-bold text-white">
                              {bestScore}/{exam.totalQuestions || exam.questionCount}
                            </span>
                          )}
                          {bestPercentage && (
                            <span className={`text-lg font-bold ${
                              isPassed ? 'text-green-200' : 'text-gray-200'
                            }`}>
                              {bestPercentage}%
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                    
                    {/* Exam Details */}
                    <div className="mb-4 text-sm space-y-1">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Duration:</span>
                        <span className="text-white">{exam.duration} minutes</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Questions:</span>
                        <span className="text-white">{exam.totalQuestions || exam.questionCount}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Passing Score:</span>
                        <span className="text-white">{exam.passingScore}%</span>
                      </div>
                    </div>
                    
                    {/* Progress Information with userStatus data */}
                    <div className="mb-4">
                      {attemptCount > 0 ? (
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className={`${
                              isPassed ? 'text-green-200' : 
                              examStatus.status === 'not-attempted' ? 'text-blue-200' : 
                              examStatus.status === 'in-progress' ? 'text-yellow-200' :
                              'text-gray-300'
                            }`}>
                              Attempts Used
                            </span>
                            <span className={`${
                              isPassed ? 'text-green-200' : 'text-gray-300'
                            }`}>
                              {attemptCount}/{maxAttempts}
                            </span>
                          </div>
                          <div className="w-full bg-gray-600 rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full ${
                                isPassed ? 'bg-green-400' : 
                                isInProgress ? 'bg-yellow-400' :
                                remainingAttempts > 0 ? 'bg-blue-400' : 'bg-red-400'
                              }`}
                              style={{ width: `${Math.min((attemptCount / maxAttempts) * 100, 100)}%` }}
                            ></div>
                          </div>
                        </div>
                      ) : (
                        <span className="text-sm font-medium text-blue-200">
                          No attempts yet - Ready to start!
                        </span>
                      )}
                    </div>
                    
                    <div className="mt-4">
                      {/* Enhanced Action Buttons with userStatus awareness */}
                      {!isPassed && canAttempt && remainingAttempts > 0 && (
                        <Link
                          to={`/attend-exam/${exam._id || exam.examId}`}
                          className={`px-4 py-2 rounded text-sm font-medium transition mr-2 inline-block ${
                            examStatus.status === 'not-attempted' 
                              ? 'bg-blue-600 text-white hover:bg-blue-700'
                              : isInProgress
                              ? 'bg-yellow-600 text-white hover:bg-yellow-700'
                              : 'bg-green-600 text-white hover:bg-green-700'
                          }`}
                        >
                          {examStatus.status === 'not-attempted' ? 'Start Exam' : 
                           isInProgress ? 'Continue Exam' : 'Retake Exam'}
                        </Link>
                      )}
                      
                      {/* View Details Button */}
                      <Link
                        to={`/exam-details/${exam._id || exam.examId}`}
                        className="px-4 py-2 rounded text-sm font-medium bg-gray-600 text-white hover:bg-gray-700 transition inline-block"
                      >
                        View Details
                      </Link>
                      
                      {/* Status Messages */}
                      <div className="mt-3">
                        {isPassed && (
                          <div className="text-green-300 text-sm font-medium">
                            ✅ Exam completed successfully!
                          </div>
                        )}
                        
                        {!canAttempt && !isPassed && (
                          <div className="text-red-300 text-sm font-medium">
                            ❌ Maximum attempts reached ({attemptCount}/{maxAttempts})
                          </div>
                        )}
                        
                        {isInProgress && (
                          <div className="text-yellow-300 text-sm font-medium">
                            ⏳ You have an exam in progress
                          </div>
                        )}
                      </div>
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

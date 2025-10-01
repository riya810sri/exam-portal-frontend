import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { apiRequest } from '../../config/api'
import { EndPOINTS } from "../../config/endpoints";

const ExamDetails = () => {
  const [exam, setExam] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userAttempts, setUserAttempts] = useState([]);
  const params = useParams();
  const { id } = params;
  const navigate = useNavigate();

  console.log("ExamDetails - Exam ID:", id);

  useEffect(() => {
    if (!id || id === "create-exam") {
      console.error("Invalid Exam ID!");
      navigate("/exam");
      return;
    }

    const fetchExamDetails = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const sessionId = localStorage.getItem('sessionId');
        if (!sessionId) {
          setError('Authentication required. Please log in again.');
          setLoading(false);
          return;
        }

        console.log("ExamDetails - Fetching details for exam ID:", id);
        
        // Fetch exam details with authentication
        const response = await apiRequest(
          EndPOINTS.examDetails(id),
          null,
          {
            headers: {
              Authorization: sessionId
            }
          }
        );
        
        console.log("ExamDetails - Exam response:", response);
        setExam(response);
        
        // Also try to fetch user's attempt history for this exam
        try {
          const attemptsResponse = await apiRequest(
            EndPOINTS.examAttempts(id),
            null,
            {
              headers: {
                Authorization: sessionId
              }
            }
          );
          
          console.log("ExamDetails - Attempts response:", attemptsResponse);
          if (attemptsResponse && Array.isArray(attemptsResponse.attempts)) {
            setUserAttempts(attemptsResponse.attempts);
          }
        } catch (attemptError) {
          console.log("ExamDetails - Could not fetch attempts (this is normal):", attemptError);
          // It's okay if we can't fetch attempts - not all users may have attempts
        }
        
      } catch (error) {
        console.error('ExamDetails - Error fetching exam details:', error);
        setError(`Failed to load exam details: ${error.message || 'Please try again later.'}`);
      } finally {
        setLoading(false);
      }
    };
    
    fetchExamDetails();
  }, [id, navigate]);

  // Helper functions
  const getQuestionCount = (exam) => {
    if (!exam) return 0;
    
    console.log('ExamDetails - getQuestionCount input exam:', exam.title || 'Unknown exam');
    
    // Check for direct totalQuestions property first (most reliable)
    if (typeof exam.totalQuestions === 'number') {
      console.log('ExamDetails - Found totalQuestions:', exam.totalQuestions);
      return exam.totalQuestions;
    }
    
    // Check for questionCount property
    if (typeof exam.questionCount === 'number') {
      console.log('ExamDetails - Found questionCount:', exam.questionCount);
      return exam.questionCount;
    }
    
    // Calculate from sections if available
    if (exam.sections) {
      const mcqsCount = exam.sections.mcqs?.length || 0;
      const shortAnswersCount = exam.sections.shortAnswers?.length || 0;
      const totalFromSections = mcqsCount + shortAnswersCount;
      
      if (totalFromSections > 0) {
        console.log('ExamDetails - Using sections count - MCQs:', mcqsCount, 'Short Answers:', shortAnswersCount);
        return totalFromSections;
      }
    }
    
    // Check if there's a questions array directly
    if (Array.isArray(exam.questions)) {
      console.log('ExamDetails - Using questions array length:', exam.questions.length);
      return exam.questions.length;
    }
    
    console.log('ExamDetails - No question count found, returning 0');
    return 0;
  };

  const getExamStatus = (exam) => {
    if (!exam) return 'Unknown';
    
    if (exam.status) {
      return exam.status.charAt(0).toUpperCase() + exam.status.slice(1).toLowerCase();
    }
    
    return 'Draft';
  };

  const canTakeExam = (exam, attempts) => {
    if (!exam) return false;
    
    // Check if exam is published/approved
    if (exam.status !== 'PUBLISHED' && exam.status !== 'APPROVED') {
      return false;
    }
    
    // Check attempt limits (assuming max 2 attempts)
    if (Array.isArray(attempts) && attempts.length >= 2) {
      return false;
    }
    
    // Check if user already passed
    if (Array.isArray(attempts)) {
      const hasPassed = attempts.some(attempt => attempt.passed === true || attempt.status === 'PASSED');
      if (hasPassed) return false;
    }
    
    return true;
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading exam details...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="max-w-md mx-auto text-center bg-white p-8 rounded-lg shadow-lg">
          <div className="text-red-500 text-xl mb-4">⚠️</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Error Loading Exam</h2>
          <p className="text-red-600 mb-4">{error}</p>
          <div className="space-x-4">
            <button
              onClick={() => window.location.reload()}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
            >
              Retry
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700 transition"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // No exam data
  if (!exam) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="max-w-md mx-auto text-center bg-white p-8 rounded-lg shadow-lg">
          <div className="text-gray-400 text-4xl mb-4">📄</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">No Exam Found</h2>
          <p className="text-gray-600 mb-4">The exam you're looking for doesn't exist or has been removed.</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Breadcrumb Navigation */}
        <nav className="mb-6">
          <div className="flex items-center space-x-2 text-sm">
            <Link to="/dashboard" className="text-blue-600 hover:text-blue-800">Dashboard</Link>
            <span className="text-gray-400">›</span>
            <span className="text-gray-600">Exam Details</span>
          </div>
        </nav>

        {/* Main Content */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          {/* Header Section */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h1 className="text-3xl font-bold mb-2">{exam.title}</h1>
                <p className="text-blue-100 text-lg">{exam.description || 'No description available'}</p>
              </div>
              <div className="text-right">
                <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                  exam.status === 'PUBLISHED' || exam.status === 'APPROVED' 
                    ? 'bg-green-500 text-white'
                    : exam.status === 'PENDING'
                    ? 'bg-yellow-500 text-white'
                    : 'bg-gray-500 text-white'
                }`}>
                  {getExamStatus(exam)}
                </span>
              </div>
            </div>
          </div>

          {/* Content Section */}
          <div className="p-6">
            {/* Exam Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="flex items-center">
                  <div className="text-blue-600 text-2xl mr-3">⏱️</div>
                  <div>
                    <p className="text-sm text-gray-600">Duration</p>
                    <p className="text-lg font-semibold text-gray-800">{exam.duration || 'Not specified'} minutes</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="flex items-center">
                  <div className="text-green-600 text-2xl mr-3">📝</div>
                  <div>
                    <p className="text-sm text-gray-600">Total Questions</p>
                    <p className="text-lg font-semibold text-gray-800">{getQuestionCount(exam)}</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                <div className="flex items-center">
                  <div className="text-purple-600 text-2xl mr-3">🎯</div>
                  <div>
                    <p className="text-sm text-gray-600">Passing Score</p>
                    <p className="text-lg font-semibold text-gray-800">{exam.passingScore || 'Not specified'}%</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Questions Preview */}
            {exam.sections && (
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">Question Overview</h2>
                
                {/* MCQ Questions */}
                {exam.sections.mcqs && exam.sections.mcqs.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-gray-700 mb-3 flex items-center">
                      <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm mr-2">
                        MCQ
                      </span>
                      Multiple Choice Questions ({exam.sections.mcqs.length})
                    </h3>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {exam.sections.mcqs.slice(0, 5).map((question, index) => (
                          <div key={index} className="flex items-start">
                            <span className="bg-blue-600 text-white text-xs px-2 py-1 rounded mr-2 mt-0.5">
                              {index + 1}
                            </span>
                            <p className="text-gray-700 text-sm leading-relaxed">
                              {question.questionText || question.question || 'Question text not available'}
                            </p>
                          </div>
                        ))}
                        {exam.sections.mcqs.length > 5 && (
                          <p className="text-gray-500 text-sm italic mt-2">
                            ... and {exam.sections.mcqs.length - 5} more questions
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Short Answer Questions */}
                {exam.sections.shortAnswers && exam.sections.shortAnswers.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-gray-700 mb-3 flex items-center">
                      <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-sm mr-2">
                        SHORT
                      </span>
                      Short Answer Questions ({exam.sections.shortAnswers.length})
                    </h3>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {exam.sections.shortAnswers.slice(0, 5).map((question, index) => (
                          <div key={index} className="flex items-start">
                            <span className="bg-green-600 text-white text-xs px-2 py-1 rounded mr-2 mt-0.5">
                              {index + 1}
                            </span>
                            <p className="text-gray-700 text-sm leading-relaxed">
                              {question.questionText || question.question || 'Question text not available'}
                            </p>
                          </div>
                        ))}
                        {exam.sections.shortAnswers.length > 5 && (
                          <p className="text-gray-500 text-sm italic mt-2">
                            ... and {exam.sections.shortAnswers.length - 5} more questions
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* No Questions Available */}
                {(!exam.sections.mcqs || exam.sections.mcqs.length === 0) && 
                 (!exam.sections.shortAnswers || exam.sections.shortAnswers.length === 0) && (
                  <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
                    <p className="text-yellow-800">
                      <span className="font-medium">⚠️ No questions available.</span> 
                      This exam doesn't have any questions added yet.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* User Attempt History */}
            {userAttempts && userAttempts.length > 0 && (
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">Your Attempt History</h2>
                <div className="space-y-3">
                  {userAttempts.map((attempt, index) => (
                    <div key={index} className="bg-gray-50 p-4 rounded-lg border">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-gray-800">
                            Attempt {index + 1}
                            <span className={`ml-2 px-2 py-1 rounded text-xs ${
                              attempt.passed 
                                ? 'bg-green-100 text-green-800' 
                                : attempt.status === 'COMPLETED'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-yellow-100 text-yellow-800'
                            }`}>
                              {attempt.passed ? 'PASSED' : attempt.status || 'IN PROGRESS'}
                            </span>
                          </p>
                          {attempt.score !== undefined && attempt.totalQuestions && (
                            <p className="text-sm text-gray-600">
                              Score: {attempt.score}/{attempt.totalQuestions} 
                              ({Math.round((attempt.score / attempt.totalQuestions) * 100)}%)
                            </p>
                          )}
                        </div>
                        {attempt.submittedAt && (
                          <p className="text-sm text-gray-500">
                            {new Date(attempt.submittedAt).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="border-t pt-6">
              <div className="flex flex-col sm:flex-row gap-4">
                {canTakeExam(exam, userAttempts) ? (
                  <Link
                    to={`/attend-exam/${exam._id}`}
                    className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition font-medium text-center"
                  >
                    🚀 Take Exam
                  </Link>
                ) : (
                  <div className="bg-gray-100 text-gray-500 px-6 py-3 rounded-lg text-center font-medium">
                    {userAttempts.some(a => a.passed) ? '✅ Already Passed' : 
                     userAttempts.length >= 2 ? '❌ Attempt Limit Reached' :
                     '⏳ Exam Not Available'}
                  </div>
                )}
                
                <button
                  onClick={() => navigate('/dashboard')}
                  className="bg-gray-600 text-white px-6 py-3 rounded-lg hover:bg-gray-700 transition font-medium"
                >
                  ← Back to Dashboard
                </button>
                
                {userAttempts.length > 0 && (
                  <Link
                    to={`/exam-results/${exam._id}`}
                    className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition font-medium text-center"
                  >
                    📊 View Results
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExamDetails;

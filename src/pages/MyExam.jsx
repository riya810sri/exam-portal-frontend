import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import examAttendanceApi from '../api/examAttendanceApi';

const MyExams = () => {
  const navigate = useNavigate();
  const [examHistory, setExamHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('completed');
  const [expandedCards, setExpandedCards] = useState(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('latest');
  const itemsPerPage = 6; // 6 cards per page (2 rows x 3 columns)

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

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'IN_PROGRESS':
        return 'bg-yellow-100 text-yellow-800';
      case 'NOT_STARTED':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getResultColor = (result) => {
    return result === 'PASSED' ? 'text-green-600' : 'text-red-600';
  };

  const toggleCard = (examId) => {
    const newExpanded = new Set(expandedCards);
    if (newExpanded.has(examId)) {
      newExpanded.delete(examId);
    } else {
      newExpanded.add(examId);
    }
    setExpandedCards(newExpanded);
  };

  // Pagination calculations
  const allExams = examHistory?.data?.exams || [];
  
  // Filter and search functionality
  const filteredExams = allExams.filter(exam => {
    // Search filter
    const matchesSearch = exam.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         exam.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Status filter
    let matchesStatus = true;
    if (statusFilter === 'passed') {
      matchesStatus = exam.hasPassed;
    } else if (statusFilter === 'failed') {
      matchesStatus = !exam.hasPassed;
    }
    
    return matchesSearch && matchesStatus;
  });

  // Sort functionality
  const sortedExams = [...filteredExams].sort((a, b) => {
    switch (sortBy) {
      case 'latest':
        return new Date(b.latestAttemptDate) - new Date(a.latestAttemptDate);
      case 'oldest':
        return new Date(a.latestAttemptDate) - new Date(b.latestAttemptDate);
      case 'title':
        return a.title.localeCompare(b.title);
      case 'bestScore':
        return b.bestPercentage - a.bestPercentage;
      default:
        return 0;
    }
  });

  const totalExams = sortedExams.length;
  const totalPages = Math.ceil(totalExams / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentExams = sortedExams.slice(startIndex, endIndex);

  const goToPage = (page) => {
    setCurrentPage(page);
    setExpandedCards(new Set()); // Close all expanded cards when changing page
  };

  const goToPrevPage = () => {
    if (currentPage > 1) {
      goToPage(currentPage - 1);
    }
  };

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      goToPage(currentPage + 1);
    }
  };

  // Reset page when filters change
  const handleSearchChange = (value) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleStatusFilterChange = (value) => {
    setStatusFilter(value);
    setCurrentPage(1);
  };

  const handleSortChange = (value) => {
    setSortBy(value);
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">My Exam</h1>
          <p className="text-gray-600">Track your exam performance and attempt</p>
          {totalExams > 0 && (
            <div className="mt-2 text-sm text-gray-500">
              Showing {startIndex + 1}-{Math.min(endIndex, totalExams)} of {totalExams} exams
              {(searchTerm || statusFilter !== 'all') && (
                <span className="ml-2 text-blue-600">
                  (filtered from {allExams.length} total)
                </span>
              )}
            </div>
          )}
        </div>

        {/* Search and Filter Bar */}
        {allExams.length > 0 && (
          <div className="mb-6 bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Search Input */}
              <div className="relative">
                <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <input
                    type="text"
                    placeholder="Search exams by title or description..."
                    value={searchTerm}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 text-sm"
                  />
                </div>
              </div>

              {/* Status Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => handleStatusFilterChange(e.target.value)}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 cursor-pointer"
                >
                  <option value="all">All Status</option>
                  <option value="passed">Passed Only</option>
                  <option value="failed">Failed Only</option>
                </select>
              </div>

              {/* Sort Dropdown */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sort by</label>
                <select
                  value={sortBy}
                  onChange={(e) => handleSortChange(e.target.value)}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 cursor-pointer"
                >
                  <option value="latest">Latest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="title">Title A-Z</option>
                  <option value="bestScore">Best Score</option>
                </select>
              </div>
            </div>

            {/* Clear Filters Button */}
            {(searchTerm || statusFilter !== 'all' || sortBy !== 'latest') && (
              <div className="mt-3 flex justify-end">
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('all');
                    setSortBy('latest');
                    setCurrentPage(1);
                  }}
                  className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                >
                  Clear all filters
                </button>
              </div>
            )}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex">
              <div className="text-red-400">
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-red-800 font-medium">Error</h3>
                <p className="text-red-700">{error}</p>
              </div>
            </div>
          </div>
        ) : (
          <div>
            {!examHistory || !examHistory.data?.exams?.length ? (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No exam history found</h3>
                <p className="text-gray-500">You haven't taken any exams yet.</p>
              </div>
            ) : filteredExams.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <svg className="mx-auto h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No exams found</h3>
                <p className="text-gray-500 mb-4">Try adjusting your search or filter criteria.</p>
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('all');
                    setSortBy('latest');
                    setCurrentPage(1);
                  }}
                  className="text-blue-600 hover:text-blue-800 font-medium"
                >
                  Clear all filters
                </button>
              </div>
            ) : (
              <div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {currentExams.map((exam, idx) => (
                  <div key={idx} className="bg-white rounded-lg shadow-lg hover:shadow-xl transition-shadow duration-300 overflow-hidden border border-gray-200">
                    {/* Card Header */}
                    <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-4">
                      <h3 className="text-lg font-bold text-white mb-1 truncate">{exam.title}</h3>
                      <p className="text-blue-100 text-sm line-clamp-2">{exam.description}</p>
                    </div>

                    {/* Card Body */}
                    <div className="p-4">
                      {/* Quick Stats */}
                      <div className="grid grid-cols-2 gap-3 mb-4">
                        <div className="bg-gray-50 rounded-lg p-3 text-center">
                          <div className="text-lg font-bold text-gray-900">{exam.bestPercentage}%</div>
                          <div className="text-xs text-gray-600">Best Score</div>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-3 text-center">
                          <div className="text-lg font-bold text-gray-900">{exam.attempts?.length || 0}</div>
                          <div className="text-xs text-gray-600">Attempts</div>
                        </div>
                      </div>

                      {/* Status */}
                      <div className="flex justify-between items-center mb-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${exam.hasPassed ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                          {exam.hasPassed ? 'PASSED' : 'NOT PASSED'}
                        </span>
                        <span className="text-xs text-gray-500">{exam.duration} min</span>
                      </div>

                      {/* Dropdown Toggle */}
                      <button
                        onClick={() => toggleCard(exam.examId)}
                        className="w-full flex justify-between items-center p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors duration-200"
                      >
                        <span className="text-sm font-medium text-gray-700">View Attempts</span>
                        <svg 
                          className={`w-5 h-5 text-gray-500 transition-transform duration-200 ${expandedCards.has(exam.examId) ? 'rotate-180' : ''}`}
                          fill="none" 
                          stroke="currentColor" 
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>

                      {/* Expanded Content */}
                      {expandedCards.has(exam.examId) && (
                        <div className="mt-4 space-y-3 border-t pt-4">
                          <h4 className="text-sm font-semibold text-gray-900 mb-3">Attempt History</h4>
                          {exam.attempts && exam.attempts.length > 0 ? (
                            <div className="max-h-64 overflow-y-auto space-y-2">
                              {exam.attempts.map((attempt, attemptIdx) => (
                                <div key={attemptIdx} className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                                  {/* Attempt Header */}
                                  <div className="flex justify-between items-center mb-2">
                                    <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">
                                      #{attempt.attemptNumber}
                                    </span>
                                    <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(attempt.status)}`}>
                                      {attempt.statusText}
                                    </span>
                                  </div>
                                  
                                  {/* Attempt Details */}
                                  <div className="space-y-1 text-xs text-gray-600">
                                    <div className="flex justify-between">
                                      <span>Date:</span>
                                      <span className="font-medium">{attempt.startDate}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span>Time:</span>
                                      <span className="font-medium">{attempt.startTime} - {attempt.endTime}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span>Duration:</span>
                                      <span className="font-medium">{attempt.duration}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span>Score:</span>
                                      <span className="font-medium">{attempt.score}/{attempt.totalQuestions} ({attempt.percentage}%)</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span>Result:</span>
                                      <span className={`font-semibold ${getResultColor(attempt.result)}`}>
                                        {attempt.result}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Action Buttons */}
                                  <div className="mt-2 flex gap-2">
                                    {attempt.canContinue && (
                                      <button className="flex-1 bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-xs font-medium transition-colors">
                                        Continue
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-center py-4 text-gray-500 text-sm">
                              No attempts found
                            </div>
                          )}
                          
                          {/* Last Attempt Info */}
                          <div className="mt-3 pt-3 border-t border-gray-200">
                            <div className="text-xs text-gray-500 text-center">
                              Last Attempt: {formatDate(exam.latestAttemptDate)}
                            </div>
                            <div className="text-xs text-gray-700 text-center font-medium mt-1">
                              {exam.formattedBestScore}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-8 flex justify-center items-center space-x-2">
                    {/* Previous Button */}
                    <button
                      onClick={goToPrevPage}
                      disabled={currentPage === 1}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        currentPage === 1
                          ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                          : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
                      }`}
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>

                    {/* Page Numbers */}
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <button
                        key={page}
                        onClick={() => goToPage(page)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          currentPage === page
                            ? 'bg-blue-600 text-white'
                            : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
                        }`}
                      >
                        {page}
                      </button>
                    ))}

                    {/* Next Button */}
                    <button
                      onClick={goToNextPage}
                      disabled={currentPage === totalPages}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        currentPage === totalPages
                          ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                          : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
                      }`}
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyExams;
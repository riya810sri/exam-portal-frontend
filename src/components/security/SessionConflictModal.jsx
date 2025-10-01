import React from 'react';

const SessionConflictModal = ({ 
  isOpen, 
  conflictData, 
  examTitle,
  onContinueExisting, 
  onStartNew, 
  onCancel,
  isLoading = false 
}) => {
  if (!isOpen) return null;

  console.log('SessionConflictModal: Rendering with data:', conflictData);

  const formatDateTime = (dateString) => {
    if (!dateString) return 'Unknown';
    try {
      return new Date(dateString).toLocaleString();
    } catch (error) {
      return 'Invalid date';
    }
  };

  const calculateTimeRemaining = (startTime, duration) => {
    if (!startTime || !duration) return 'Unknown';
    
    try {
      const startDate = new Date(startTime);
      const endDate = new Date(startDate.getTime() + (duration * 60 * 1000)); // duration in minutes
      const now = new Date();
      const remainingMs = endDate.getTime() - now.getTime();
      
      if (remainingMs <= 0) return 'Expired';
      
      const minutes = Math.floor(remainingMs / (1000 * 60));
      const hours = Math.floor(minutes / 60);
      const remainingMinutes = minutes % 60;
      
      if (hours > 0) {
        return `${hours}h ${remainingMinutes}m`;
      }
      return `${remainingMinutes}m`;
    } catch (error) {
      return 'Unknown';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="border-b border-gray-200 px-6 py-4">
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Existing Exam Session Detected</h3>
              <p className="text-sm text-gray-600">You have an active session for this exam</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="px-6 py-4">
          <div className="mb-6">
            <h4 className="font-medium text-gray-900 mb-2">Exam: {examTitle}</h4>
            <p className="text-sm text-gray-600 mb-4">
              We found an existing exam session. You can continue where you left off or start a completely new attempt.
            </p>
          </div>

          {/* Existing Session Details */}
          {conflictData && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <h5 className="font-medium text-blue-900 mb-3 flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Current Session Details
              </h5>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium text-blue-800">Status:</span>
                  <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                    {conflictData.status || 'In Progress'}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-blue-800">Started:</span>
                  <span className="ml-2 text-blue-700">
                    {formatDateTime(conflictData.startTime)}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-blue-800">Progress:</span>
                  <span className="ml-2 text-blue-700">
                    {conflictData.currentQuestion || 0} of {conflictData.totalQuestions || 0} questions
                  </span>
                </div>
                <div>
                  <span className="font-medium text-blue-800">Time Remaining:</span>
                  <span className="ml-2 text-blue-700">
                    {calculateTimeRemaining(conflictData.startTime, conflictData.duration)}
                  </span>
                </div>
                {conflictData.answeredQuestions !== undefined && (
                  <div>
                    <span className="font-medium text-blue-800">Answered:</span>
                    <span className="ml-2 text-blue-700">
                      {conflictData.answeredQuestions} questions
                    </span>
                  </div>
                )}
                {conflictData.attemptId && (
                  <div>
                    <span className="font-medium text-blue-800">Attempt ID:</span>
                    <span className="ml-2 text-blue-700 font-mono text-xs">
                      {conflictData.attemptId}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Action Options */}
          <div className="space-y-4">
            {/* Continue Option */}
            <div className="border border-green-200 rounded-lg p-4 bg-green-50">
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 mt-1">
                  <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                    <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <div className="flex-1">
                  <h6 className="font-medium text-green-900">Continue Existing Session (Recommended)</h6>
                  <p className="text-sm text-green-700 mt-1">
                    Resume your exam from where you left off. Your progress and answers will be preserved.
                  </p>
                </div>
              </div>
            </div>

            {/* Start New Option */}
            <div className="border border-red-200 rounded-lg p-4 bg-red-50">
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 mt-1">
                  <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center">
                    <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                  </div>
                </div>
                <div className="flex-1">
                  <h6 className="font-medium text-red-900">Start New Attempt</h6>
                  <p className="text-sm text-red-700 mt-1">
                    <strong>Warning:</strong> This will permanently discard your current progress and start over. 
                    This action cannot be undone.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 px-6 py-4 bg-gray-50 rounded-b-lg">
          <div className="flex flex-col sm:flex-row gap-3 sm:justify-end">
            <button
              onClick={onCancel}
              disabled={isLoading}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              onClick={onStartNew}
              disabled={isLoading}
              className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Starting New...
                </>
              ) : (
                'Start New Attempt'
              )}
            </button>
            <button
              onClick={onContinueExisting}
              disabled={isLoading}
              className="px-4 py-2 text-sm font-medium text-white bg-green-600 border border-transparent rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Continuing...
                </>
              ) : (
                'Continue Session'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SessionConflictModal;

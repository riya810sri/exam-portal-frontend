import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || '';

const QuestionList = () => {
  const { examId } = useParams();
  const navigate = useNavigate();

  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [userAnswers, setUserAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [examCompleted, setExamCompleted] = useState(false);
  const [results, setResults] = useState(null);

  const user = JSON.parse(localStorage.getItem("user"));
  const isAdmin = user?.role === "admin";

  const startExamSession = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        alert("You must be logged in to start the exam");
        return;
      }

      const response = await axios.get(
        `${API_BASE_URL}/api/exam-attendance/${examId}/attend`,
        {
          headers: {
            'Authorization': token
          }
        }
      );

      console.log("Exam session started:", response.data);
    } catch (error) {
      console.error("Error starting exam session:", error);
      alert("Failed to start exam session. Please try again.");
    }
  };

  const fetchQuestions = async () => {
    try {
      setLoading(true);
      console.log(`Fetching questions for exam ID: ${examId}`);
      const response = await axios.get(`${API_BASE_URL}/api/questions/${examId}`);
      console.log("Questions data:", response.data);
      setQuestions(response.data);
    } catch (error) {
      console.error("Error fetching questions:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (examId && !isAdmin) {
      startExamSession();
    }
    fetchQuestions();
  }, [examId, isAdmin]);

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API_BASE_URL}/api/questions/${id}`);
      setQuestions((prev) => prev.filter((q) => q._id !== id));
      alert("Question deleted successfully!");
    } catch (error) {
      console.error("Error deleting question:", error);
    }
  };

  const handleAnswerChange = (questionId, answer) => {
    setUserAnswers((prev) => ({
      ...prev,
      [questionId]: answer,
    }));
  };

  const handleNext = async () => {
    const currentQuestion = questions[currentIndex];
    if (!userAnswers[currentQuestion._id]) {
      return alert("Please select or write an answer");
    }

    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      try {
        setLoading(true);
        // Get token from localStorage
        const token = localStorage.getItem('token');
        if (!token) {
          alert("You must be logged in to submit answers");
          return;
        }

        console.log("Submitting answers:", {
          examId,
          userId: user?._id,
          answers: userAnswers
        });

        // Submit the exam
        const completeResponse = await axios.post(
          `${API_BASE_URL}/api/exam-attendance/${examId}/complete`,
          {
            answers: userAnswers
          },
          {
            headers: {
              'Authorization': token
            }
          }
        );

        console.log("Completion response:", completeResponse.data);
        
        if (completeResponse.data) {
          // Try to get result
          try {
            const resultResponse = await axios.get(
              `${API_BASE_URL}/api/exam-attendance/${examId}/result`,
              {
                headers: {
                  'Authorization': token
                }
              }
            );
            
            console.log("Result:", resultResponse.data);
            setResults(resultResponse.data);
          } catch (resultError) {
            console.error("Error fetching result:", resultError);
          }
          
          // Mark exam as completed
          setExamCompleted(true);
        }
      } catch (error) {
        console.error("Error submitting answers:", error);
        if (error.response) {
          console.error("Error response:", error.response.data);
          alert(`Failed to submit answers: ${error.response.data.message || 'Please try again.'}`);
        } else {
          alert("Failed to submit answers. Please try again.");
        }
      } finally {
        setLoading(false);
      }
    }
  };

  const handleAddQuestion = () => {
    navigate(`/exam/${examId}/add-question`);
  };

  // Add result screen
  const renderResultScreen = () => {
    return (
      <div className="p-6 border bg-gray-50 rounded-lg text-center">
        <h2 className="text-2xl font-bold mb-4">Exam Completed</h2>
        
        {results ? (
          <div className="mb-4">
            <div className="text-xl mb-2">
              Your Score: <span className="font-bold">{results.score}/{results.totalQuestions}</span>
            </div>
            <div className="text-lg mb-4">
              {results.passed ? (
                <span className="text-green-600 font-bold">PASSED</span>
              ) : (
                <span className="text-red-600 font-bold">FAILED</span>
              )}
            </div>
            
            <button
              onClick={() => navigate('/dashboard')}
              className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 mt-4"
            >
              Return to Dashboard
            </button>
          </div>
        ) : (
          <div>
            <p className="mb-4">Your answers have been submitted.</p>
            <button
              onClick={() => navigate('/dashboard')}
              className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 mt-4"
            >
              Return to Dashboard
            </button>
          </div>
        )}
      </div>
    );
  };

  if (loading) return <p className="text-center">Loading...</p>;

  return (
    <div className="max-w-3xl mx-auto p-6 bg-gray-900 text-black rounded-lg shadow-lg">
      <h2 className="text-xl font-bold mb-4 text-white">Exam Questions</h2>

      {isAdmin ? (
        <>
          <div className="mb-4 text-right ">
            <button
              onClick={handleAddQuestion}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              + Add Question
            </button>
          </div>
          {questions.length === 0 ? (
            <div className="text-center text-gray-500 p-6 border rounded-lg bg-gray-50">
              <h3 className="text-lg font-semibold mb-2">No Questions Added Yet</h3>
            </div>
          ) : (
            questions.map((q) => (
              <div key={q._id} className="border-b p-4 bg-gray-50 rounded mb-4">
                <p className="font-semibold text-gray-800">{q.questionText}</p>
                {q.type === "MCQ" ? (
                  <ul className="ml-4 mt-2">
                    {q.options.map((opt, idx) => (
                      <li key={idx}>
                        <label className="inline-flex items-center space-x-2">
                          <input
                            type="radio"
                            name={`answer-${q._id}`}
                            value={opt}
                            disabled
                          />
                          <span>{opt}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <input
                    type="text"
                    placeholder="Answer"
                    disabled
                    className="mt-2 w-full border px-3 py-2 rounded bg-gray-200"
                  />
                )}
                <button
                  onClick={() => handleDelete(q._id)}
                  className="text-red-500 text-sm mt-2 hover:underline"
                >
                  Delete
                </button>
              </div>
            ))
          )}
        </>
      ) : (
        <>
          {examCompleted ? (
            renderResultScreen()
          ) : questions.length > 0 ? (
            <div className="p-4 border bg-gray-50 rounded-lg">
              <p className="font-semibold text-gray-800 mb-2">
                Question {currentIndex + 1} of {questions.length}
              </p>
              <p className="mb-3">{questions[currentIndex].questionText}</p>

              {questions[currentIndex].type === "MCQ" ? (
                <ul className="ml-4 space-y-2">
                  {questions[currentIndex].options.map((opt, idx) => (
                    <li key={idx}>
                      <label className="inline-flex items-center space-x-2">
                        <input
                          type="radio"
                          name={`answer-${questions[currentIndex]._id}`}
                          value={opt}
                          checked={userAnswers[questions[currentIndex]._id] === opt}
                          onChange={() =>
                            handleAnswerChange(questions[currentIndex]._id, opt)
                          }
                        />
                        <span>{opt}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              ) : (
                <input
                  type="text"
                  placeholder="Write your answer"
                  className="mt-3 w-full border px-3 py-2 rounded"
                  value={userAnswers[questions[currentIndex]._id] || ""}
                  onChange={(e) =>
                    handleAnswerChange(questions[currentIndex]._id, e.target.value)
                  }
                />
              )}

              <div className="mt-6 text-center">
                <button
                  onClick={handleNext}
                  className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700"
                  disabled={loading}
                >
                  {loading ? "Processing..." : currentIndex === questions.length - 1 ? "Submit Exam" : "Next Question"}
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center text-white p-4">
              <p>No questions available for this exam.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default QuestionList;

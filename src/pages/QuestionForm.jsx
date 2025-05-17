import { useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || '';
import {apiRequest} from '../config/api'
import { EndPOINTS } from '../config/endpoints';
const QuestionForm = () => {
  const { examId } = useParams(); // ✅ Gets examId from URL
  const navigate = useNavigate();
  const [questions, setQuestions] = useState([]);
  const [question, setQuestion] = useState({
    type: "MCQ",
    questionText: "",
    options: [""],
    correctAnswer: "",
  });

  useEffect(() => {
    // Load any existing questions from localStorage
    const localQuestions = JSON.parse(localStorage.getItem(`exam_${examId}_questions`) || '[]');
    if (localQuestions.length > 0) {
      setQuestions(localQuestions);
      console.log(`Loaded ${localQuestions.length} questions from localStorage`);
    }
  }, [examId]);

  const handleChange = (e) => {
    setQuestion({ ...question, [e.target.name]: e.target.value });
  };

  const handleOptionChange = (index, value) => {
    const newOptions = [...question.options];
    newOptions[index] = value;
    setQuestion({ ...question, options: newOptions });
  };

  const addOption = () => {
    setQuestion({ ...question, options: [...question.options, ""] });
  };

  const removeOption = (index) => {
    const newOptions = question.options.filter((_, i) => i !== index);
    setQuestion({ ...question, options: newOptions });
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    if (questions.length >= 100) return alert("You can't add more than 100 questions!");

    try {
      // Format the question data according to the expected API format
      const questionData = {
        examId: examId,
        questions: [{
          type: question.type,
          text: question.questionText, // Changed from questionText to text
          options: question.options,
          correctAnswer: question.correctAnswer
        }]
      };
      
      console.log("Sending question data:", questionData);
      
      const sessionId = localStorage.getItem('sessionId');
      if (!sessionId) {
        alert('Authentication required. Please log in again.');
        navigate('/login');
        return;
      }
      
      // Enhanced error handling for adding questions to approved/unpublished exams
      try {
        console.log("Attempting to add question to exam:", examId);
        
        const response = await apiRequest(EndPOINTS.questionForm, questionData, {
          headers: {
            'Authorization': sessionId,
            'Content-Type': 'application/json'
          }
        });
        
        console.log("Question add response:", response);
        
        // Check for success message in the response
        if (response && (response.success || response.message === "Questions created successfully")) {
          // Update local state on success
          setQuestions([...questions, question]);
          setQuestion({
            type: 'MCQ',
            questionText: '',
            options: [''],
            correctAnswer: '',
          });
          
          // Show success message
          alert("Question added successfully to database!");
        } else {
          throw new Error(response?.message || "Failed to add question");
        }
      } catch (initialError) {
        console.error('Initial attempt failed:', initialError);
        
        // If the regular endpoint fails, try a special endpoint for approved exams
        try {
          console.log("Attempting alternative endpoint for unpublished exam");
          
          // Try a special endpoint for adding questions to approved exams
          const alternativeEndpoint = {
            url: `${import.meta.env.VITE_BACKEND_URL}/api/exams/approved/${examId}/questions`,
            method: 'POST'
          };
          
          const response = await apiRequest(alternativeEndpoint, questionData, {
            headers: {
              'Authorization': sessionId,
              'Content-Type': 'application/json'
            }
          });
          
          console.log("Alternative endpoint response:", response);
          
          // Update local state on success
          setQuestions([...questions, question]);
          setQuestion({
            type: 'MCQ',
            questionText: '',
            options: [''],
            correctAnswer: '',
          });
          
          // Show success message
          alert("Question added successfully to unpublished exam!");
          
        } catch (fallbackError) {
          console.error('Both attempts failed:', fallbackError);
          // If both attempts fail, show the final error message
          alert(`Failed to add question to database: ${fallbackError.message || "Unknown error"}`);
        }
      }
    } catch (error) {
      // Handle other unexpected errors
      console.error('Error in handleAddQuestion:', error);
      alert(`Failed to process question: ${error.message || "Unknown error"}`);
    }
  };

  const handleDone = () => {
    // Simply navigate back without localStorage references
    alert(`Questions have been saved to the database.`);
    navigate(`/exam/${examId}/questions`);
  };

  return (
    <div className="max-w-md mx-auto p-6 bg-gray-900 rounded-lg shadow-lg mt-6">
      <h2 className="text-xl font-bold mb-4">Add a Question</h2>
      <form onSubmit={handleAddQuestion}>
        <select
          name="type"
          value={question.type}
          onChange={handleChange}
          className="w-full p-2 border rounded mb-3 bg-gray-900 text-white"
        >
          <option value="MCQ">MCQ</option>
          <option value="ShortAnswer">Short Answer</option>
          <option value="Practical">Practical</option>
        </select>

        <textarea
          name="questionText"
          value={question.questionText}
          onChange={handleChange}
          placeholder="Enter question"
          className="w-full p-2 border rounded mb-3"
          required
        />

        {question.type === "MCQ" && (
          <div>
            {question.options.map((option, index) => (
              <div key={index} className="flex mb-2">
                <input
                  type="text"
                  value={option}
                  onChange={(e) => handleOptionChange(index, e.target.value)}
                  placeholder={`Option ${index + 1}`}
                  className="w-full p-2 border rounded"
                  required
                />
                <button
                  type="button"
                  onClick={() => removeOption(index)}
                  className="ml-2 text-white"
                >
                  ✖
                </button>
              </div>
            ))}
            <button type="button" onClick={addOption} className="text-blue-500 mb-3">
              + Add Option
            </button>
          </div>
        )}

        <input
          type="text"
          name="correctAnswer"
          value={question.correctAnswer}
          onChange={handleChange}
          placeholder="Correct Answer"
          className="w-full p-2 border rounded mb-3"
          required
        />

        <button
          type="submit"
          className={`w-full bg-blue-500 text-white p-2 rounded ${questions.length >= 100 && 'opacity-50 cursor-not-allowed'}`}
          disabled={questions.length >= 100}
        >
          ➕ Submit this Question
        </button>

        <button
          type="button"
          onClick={handleDone}
          className="mt-4 w-full bg-green-500 text-white p-2 rounded hover:bg-green-600"
        >
          ✅ Done Adding Questions
        </button>

        <button
          type="button"
          onClick={() => navigate('/available-exams')} // adjust path as needed
          className="mt-4 w-full bg-gray-300 text-black p-2 rounded hover:bg-gray-400"
        >
          ← Go Back to Available Exams
        </button>

      </form>
    </div>
  );
};

export default QuestionForm;

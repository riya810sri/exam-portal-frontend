import { useParams } from 'react-router-dom';
import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || '';
import {apiRequest} from '../config/api'
import { EndPOINTS } from '../config/endpoints';
const QuestionForm = () => {
  const { examId } = useParams(); // ✅ Gets examId from URL
  const navigate = useNavigate();
const [questions, setQuestions] = useState([])
  const [question, setQuestion] = useState({
    type: "MCQ",
    questionText: "",
    options: [""],
    correctAnswer: "",
  });
  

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

  // const handleSubmit = async (e) => {
  //   e.preventDefault();
  //   try {
  //     await apiRequest(EndPOINTS.questionForm, {
  //       examId : examId,
  //       questions: [question],
  //       type: question.type,
  //       questionText: question.questionText,
  //       options: question.options,
  //       correctAnswer: question.correctAnswer
      
  //     });
  //     navigate(`/exam/${examId}/questions`);
  //   } catch (error) {
  //     console.error("Error creating question:", error);
  //   }
  // };


  const handleAddQuestion = async (e) => {
    e.preventDefault();
    if (questions.length >= 100) return alert("You can't add more than 100 questions!");

    try {
      await apiRequest(EndPOINTS.questionForm, {
        examId,
        questions: [question],
        type: question.type,
        questionText: question.questionText,
        options: question.options,
        correctAnswer: question.correctAnswer,
      });

      setQuestions([...questions, question]); // track locally too if needed
      setQuestion({
        type: 'MCQ',
        questionText: '',
        options: [''],
        correctAnswer: '',
      });
    } catch (error) {
      console.error('Error creating question:', error);
    }
  };

  const handleDone = () => {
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
        <button type="submit" className="w-full bg-blue-500 text-white p-2 rounded" >
          Submit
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

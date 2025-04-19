import { useEffect, useState } from "react";
import { useParams ,useNavigate} from "react-router-dom";
import {apiRequest} from '../config/api'
import { EndPOINTS } from "../config/endpoints";
const ExamDetails = () => {
//   const { id } = useParams();
  const [exam, setExam] = useState(null);
  const [error, setError] = useState(null);
  const params = useParams(); // Capture entire params object
  console.log("Params object:", params); // Debugging
  const { id } = params; // Extract ID
  console.log("Exam ID:", id); // Debugging


  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!id || id === "create-exam") {
      console.error("Invalid Exam ID!");
      navigate("/exam"); // Redirect to Exam List
      return;
    }

    const fetchExamDetails = async () => {
      try {
        setLoading(true);
        const response = await apiRequest(EndPOINTS.examDetails(id));
        setExam(response);
      } catch (error) {
        console.error('Error fetching exam details:', error);
        setError('Failed to load exam details. Please try again later.');
      } finally {
        setLoading(false);
      }
    };
    fetchExamDetails();
  }, [id, navigate]);

  if (error) return <p className="text-red-500">{error}</p>;
  if (loading) return <p>Loading...</p>;
  if (!exam) return <p>No exam data found.</p>;


  return (
    <div className="max-w-2xl mx-auto mt-10 p-5 bg-gray-900 shadow-lg rounded-lg">
      <h2 className="text-2xl font-bold">{exam.title}</h2>
      <p className="text-gray-600">{exam.description}</p>
      <p className="text-sm text-gray-500">Duration: {exam.duration} minutes</p>
      <h3 className="text-lg font-bold mt-4">MCQs:</h3>
      <ul>
        {exam.sections.mcqs.length === 0 ? (
          <li>No MCQs added yet.</li>
        ) : (
          exam.sections.mcqs.map((q, index) => <li key={index}>{q.questionText}</li>)
        )}
      </ul>
      <h3 className="text-lg font-bold mt-4">Short Answer Questions:</h3>
      <ul>
        {exam.sections.shortAnswers.length === 0 ? (
          <li>No Short Answer Questions added yet.</li>
        ) : (
          exam.sections.shortAnswers.map((q, index) => <li key={index}>{q.questionText}</li>)
        )}
      </ul>
    </div>
  );
};

export default ExamDetails;

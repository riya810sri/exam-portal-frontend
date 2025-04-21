import React from "react";
import { Link } from "react-router-dom";

const Home = () => {
  return (
    <section className="min-h-screen flex flex-col justify-center items-center bg-gray-900 text-white text-center px-6">
      {/* Header  */}
      <h1 className="text-5xl font-bold">Welcome to Techonquer</h1>
      <p className="text-lg text-gray-300 max-w-2xl mt-4">
        A smart and efficient way to take online exams with instant results and secure authentication.
      </p>

      {/* Call-to-Action Buttons */}
      <div className="mt-6 flex gap-4">
        <Link to="/dashboard" className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700">
          Get Started
        </Link>
        <a
          href="https://www.techonquer.org/self-paced-training"
          target="_blank"
          rel="noopener noreferrer"
          className="bg-gray-800 text-white px-6 py-3 rounded-lg font-semibold hover:bg-gray-700"
        >
          Learn More
        </a>

      </div>
    </section>
  );
};

export default Home;

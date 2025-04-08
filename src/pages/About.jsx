import React from "react";

const About = () => {
  return (
    <section className="text-center py-20 bg-gray-900 min-h-screen">
      {/* About Section */}
      <h3 className="text-3xl text-gray-100 font-semibold">About Our Platform</h3>
      <p className="text-gray-100 max-w-3xl mx-auto mt-4">
        Our online exam portal is designed to help students prepare, practice, and succeed.
        With instant results, secure authentication, and a variety of subjects, we make
        exam-taking effortless and efficient.
      </p>

      {/* Features Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-12 w-full  px-6">
        <div className="bg-gray-800 p-6 rounded-lg flex flex-col items-center text-white shadow-lg">
          <h4 className="text-xl font-bold">Instant Results</h4>
          <p className="text-gray-300 text-center mt-2">Get detailed score analysis immediately after your test.</p>
        </div>
        <div className="bg-gray-800 p-6 rounded-lg flex flex-col items-center text-white shadow-lg">
          <h4 className="text-xl font-bold">Secure Authentication</h4>
          <p className="text-gray-300 text-center mt-2">Ensure fair exams with robust security measures.</p>
        </div>
        <div className="bg-gray-800 p-6 rounded-lg flex flex-col items-center text-white shadow-lg">
          <h4 className="text-xl font-bold">Multi-Subject Support</h4>
          <p className="text-gray-300 text-center mt-2">Practice exams for a variety of subjects and skills.</p>
        </div>
      </div>
    </section>
  );
};

export default About;

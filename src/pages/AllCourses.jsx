import React from 'react';
import { FaSearch } from 'react-icons/fa';

const AllCourses = () => {
  // Empty courses array
  const courses = [];

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-8">All Courses</h1>
      
      {courses.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map(course => (
            <div key={course.id} className="bg-gray-800 rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-shadow p-6">
              <div className="flex justify-center items-center mb-4">
                {course.icon}
              </div>
              <h3 className="text-xl font-bold mb-2">{course.title}</h3>
              <p className="text-gray-300 mb-4">{course.description}</p>
              <div className="flex justify-between items-center mb-4">
                <span className="text-blue-400">{course.modules} Modules</span>
                <span className="text-yellow-400">★ {course.rating}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xl font-bold text-green-400">{course.price}</span>
                <button className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">
                  Enroll Now
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 bg-gray-800 rounded-lg">
          <FaSearch className="text-6xl text-gray-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">No Courses Found</h2>
          <p className="text-gray-400">
            There are currently no courses available. Please check back later for new course offerings.
          </p>
        </div>
      )}
    </div>
  );
};

export default AllCourses; 
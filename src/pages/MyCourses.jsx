import React from 'react';
import { useNavigate } from 'react-router-dom';

const MyCourses = () => {
  const navigate = useNavigate();

  const handleGoToPurchase = () => {
    navigate('/all-courses');
  };

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">My Courses</h1>
      
      <div className="flex flex-col items-center justify-center mt-12">
        <div className="w-24 h-24 mb-6">
          <svg viewBox="0 0 100 100" className="text-blue-500 w-full h-full">
            <circle cx="50" cy="50" r="45" fill="currentColor" opacity="0.2" />
            <path 
              d="M50 15 
                 A 35 35 0 1 1 15 50 
                 A 35 35 0 1 1 50 15" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="4"
            />
            <path 
              d="M35 50 L45 60 L65 40" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="6" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            />
          </svg>
        </div>
        
        <h2 className="text-3xl text-blue-400 font-bold mb-4">No Course Found</h2>
        
        <button 
          onClick={handleGoToPurchase}
          className="px-6 py-3 bg-blue-500 text-white rounded-lg font-semibold flex items-center hover:bg-blue-600 transition-colors"
        >
          GO TO PURCHASE
          <svg className="ml-2 w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"></path>
          </svg>
        </button>
      </div>
    </div>
  );
};

export default MyCourses; 
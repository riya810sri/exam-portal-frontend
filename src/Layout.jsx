import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const Layout = ({ children }) => {
  const location = useLocation();
  
  // Determine which link is active
  const isActive = (path) => {
    return location.pathname === path;
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col md:flex-row">
      {/* Sidebar */}
      <div className="w-full md:w-64 bg-gray-800 md:min-h-screen p-4">
        <div className="flex items-center mb-8">
          <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center">
            <span className="font-bold">TQ</span>
          </div>
          <span className="ml-2 text-xl font-bold">Techonquer</span>
        </div>
        
        <nav>
          <Link to="/dashboard" className={`block p-2 rounded mb-2 ${isActive('/dashboard') ? 'bg-gray-700' : 'hover:bg-gray-700'}`}>
            <span className="flex items-center">Dashboard</span>
          </Link>
          <Link to="/my-courses" className={`block p-2 rounded mb-2 ${isActive('/my-courses') ? 'bg-gray-700' : 'hover:bg-gray-700'}`}>
            <span className="flex items-center">My Courses</span>
          </Link>
          <Link to="/all-courses" className={`block p-2 rounded mb-2 ${isActive('/all-courses') ? 'bg-gray-700' : 'hover:bg-gray-700'}`}>
            <span className="flex items-center">All Courses</span>
          </Link>
          <Link to="/support" className={`block p-2 rounded mb-2 ${isActive('/support') ? 'bg-gray-700' : 'hover:bg-gray-700'}`}>
            <span className="flex items-center">Support</span>
          </Link>
        </nav>
      </div>
      
      {/* Main Content */}
      <div className="flex-1">
        {children}
      </div>
    </div>
  );
};

export default Layout;

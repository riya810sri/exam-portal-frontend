import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

const Layout = ({ children }) => {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Determine which link is active
  const isActive = (path) => {
    return location.pathname === path;
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col md:flex-row relative">
      {/* Mobile Sidebar Toggle */}
      <button 
        className="md:hidden fixed top-4 left-4 z-20 bg-gray-800 p-2 rounded-md shadow-lg"
        onClick={toggleSidebar}
        aria-label="Toggle menu"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          {sidebarOpen ? (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          )}
        </svg>
      </button>
      
      {/* Sidebar - Fixed on mobile when open, always visible on desktop */}
      <div className={`
        w-64 bg-gray-800 p-4 transition-all duration-300 ease-in-out
        md:min-h-screen md:translate-x-0 md:static md:block
        fixed top-0 left-0 h-full z-10
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center">
            <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center">
              <span className="font-bold">TQ</span>
            </div>
            <span className="ml-2 text-xl font-bold">Techonquer</span>
          </div>
          <button 
            className="md:hidden text-white"
            onClick={toggleSidebar}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <nav>
          <Link 
            to="/dashboard" 
            className={`block p-2 rounded mb-2 ${isActive('/dashboard') ? 'bg-gray-700' : 'hover:bg-gray-700'}`}
            onClick={() => setSidebarOpen(false)}
          >
            <span className="flex items-center">Dashboard</span>
          </Link>
          <Link 
            to="/my-exam" 
            className={`block p-2 rounded mb-2 ${isActive('/my-courses') ? 'bg-gray-700' : 'hover:bg-gray-700'}`}
            onClick={() => setSidebarOpen(false)}
          >
            <span className="flex items-center">My Exam</span>
          </Link>
          <Link 
            to="/all-exam" 
            className={`block p-2 rounded mb-2 ${isActive('/all-courses') ? 'bg-gray-700' : 'hover:bg-gray-700'}`}
            onClick={() => setSidebarOpen(false)}
          >
            <span className="flex items-center">All Exam</span>
          </Link>

          <Link 
            to="/exam-history" 
            className={`block p-2 rounded mb-2 ${isActive('/exam-history') ? 'bg-gray-700' : 'hover:bg-gray-700'}`}
            onClick={() => setSidebarOpen(false)}
          >
            <span className="flex items-center">Exam History</span>
          </Link>
          <Link 
            to="/support" 
            className={`block p-2 rounded mb-2 ${isActive('/support') ? 'bg-gray-700' : 'hover:bg-gray-700'}`}
            onClick={() => setSidebarOpen(false)}
          >
            <span className="flex items-center">Support</span>
          </Link>
        </nav>
      </div>
      
      {/* Overlay to close sidebar on mobile */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-0 md:hidden"
          onClick={() => setSidebarOpen(false)}
        ></div>
      )}
      
      {/* Main Content */}
      <div className="flex-1 p-4 md:p-6">
        {children}
      </div>
    </div>
  );
};

export default Layout;

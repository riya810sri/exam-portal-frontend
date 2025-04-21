import React, { useState, useEffect } from 'react';
import { Radar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { Link } from 'react-router-dom';

// Register Chart.js components
ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

const Dashboard = () => {
  const [username, setUsername] = useState('User');

  useEffect(() => {
    // Get the username from localStorage
    const userData = localStorage.getItem('user');
    if (userData) {
      const user = JSON.parse(userData);
      setUsername(user.username);
    }
  }, []);

  // Radar chart data with empty values
  const radarData = {
    labels: ['Cloud Security', 'Purple Team', 'Red Team', 'Blue Team', 'Penetration Testing'],
    datasets: [
      {
        label: 'Current Skills',
        data: [0, 0, 0, 0, 0], // Empty data
        backgroundColor: 'rgba(54, 162, 235, 0.3)',
        borderColor: 'rgb(54, 162, 235)',
        borderWidth: 2,
        pointBackgroundColor: 'rgb(54, 162, 235)',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: 'rgb(54, 162, 235)',
        pointHoverRadius: 7,
      },
      {
        label: 'Skill Target',
        data: [0, 0, 0, 0, 0], // Empty data
        backgroundColor: 'rgba(255, 99, 132, 0.2)',
        borderColor: 'rgb(255, 99, 132)',
        borderWidth: 2,
        pointBackgroundColor: 'rgb(255, 99, 132)',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: 'rgb(255, 99, 132)',
        pointHoverRadius: 7,
      }
    ],
  };

  // Radar chart options
  const radarOptions = {
    scales: {
      r: {
        min: 0,
        max: 100,
        angleLines: {
          color: 'rgba(255, 255, 255, 0.2)',
        },
        grid: {
          color: 'rgba(255, 255, 255, 0.2)',
        },
        pointLabels: {
          color: 'white',
          font: {
            size: 12,
            weight: 'bold'
          }
        },
        ticks: {
          color: 'white',
          backdropColor: 'transparent',
          stepSize: 20,
          font: {
            size: 10
          }
        },
      },
    },
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: 'white',
          usePointStyle: true,
          pointStyle: 'circle',
          padding: 20,
          font: {
            size: 12
          }
        },
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        titleFont: {
          size: 14
        },
        bodyFont: {
          size: 13
        },
        padding: 10,
        cornerRadius: 5,
        displayColors: true,
      }
    },
    maintainAspectRatio: false,
    elements: {
      line: {
        tension: 0.2, // Makes the lines slightly curved
      }
    },
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Dashboard</h1>
      <h2 className="text-xl mb-6">User Stats: {username}</h2>
      
      {/* Exam Link */}
      <div className="mb-4">
        <Link 
          to="/exam-dashboard" 
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition duration-200 inline-block"
        >
          Exam Dashboard
        </Link>
      </div>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-gray-800 p-4 rounded-lg flex flex-col items-center">
          <h3 className="text-gray-400 mb-2">Enrolled Courses</h3>
          <div className="flex justify-between w-full items-center">
            <span className="text-3xl">0</span>
            <span className="text-2xl text-gray-600">📚</span>
          </div>
        </div>
        
        <div className="bg-gray-800 p-4 rounded-lg flex flex-col items-center">
          <h3 className="text-gray-400 mb-2">Modules Completed</h3>
          <div className="flex justify-between w-full items-center">
            <span className="text-3xl">0</span>
            <span className="text-2xl text-gray-600">📖</span>
          </div>
        </div>
        
        <div className="bg-gray-800 p-4 rounded-lg flex flex-col items-center">
          <h3 className="text-gray-400 mb-2">Flags Completed</h3>
          <div className="flex justify-between w-full items-center">
            <span className="text-3xl">0</span>
            <span className="text-2xl text-gray-600">🚩</span>
          </div>
        </div>
        
        <div className="bg-gray-800 p-4 rounded-lg flex flex-col items-center">
          <h3 className="text-gray-400 mb-2">Badges</h3>
          <div className="flex justify-between w-full items-center">
            <span className="text-3xl">0</span>
            <span className="text-2xl text-gray-600">🏆</span>
          </div>
        </div>
      </div>
      
      {/* Badges and Skill Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-gray-800 p-4 rounded-lg">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl">Badges</h3>
            <button className="text-blue-400 text-sm">View all</button>
          </div>
          <div className="flex items-center justify-center h-48">
            <p className="text-gray-400">No Badges Found</p>
          </div>
        </div>
        
       {/* <div className="bg-gray-800 p-4 rounded-lg"> 
          <h3 className="text-xl mb-4">Skill Chart</h3>
          <div className="h-64"> {/* Increased height for better visualization 
            <Radar data={radarData} options={radarOptions} />
          </div>
        </div>   */}
      </div>
    </div>
  );
};

export default Dashboard; 
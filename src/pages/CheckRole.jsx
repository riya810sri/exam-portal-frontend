import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { hasRole, getUsers, getRoles } from '../api/rolesApi';

const CheckRole = () => {
  const navigate = useNavigate();
  const [checkData, setCheckData] = useState({
    userId: '',
    roleId: ''
  });
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);

  const fetchData = async () => {
    setDataLoading(true);
    try {
      const [usersData, rolesData] = await Promise.all([
        getUsers(),
        getRoles()
      ]);
      setUsers(usersData);
      setRoles(rolesData);
    } catch (err) {
      if (err.message === 'Please login to perform this action') {
        navigate('/login');
      } else {
        setError('Failed to load users and roles. Please try again.');
      }
    } finally {
      setDataLoading(false);
    }
  };

  // Fetch data when component mounts
  useEffect(() => {
    fetchData();
  }, [navigate]);

  // Add a refresh button to manually refetch roles
  const handleRefresh = (e) => {
    e.preventDefault();
    fetchData();
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setCheckData(prev => ({
      ...prev,
      [name]: value
    }));
    setResult(null);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);

    if (!checkData.userId || !checkData.roleId) {
      setError('Please select both user and role');
      setLoading(false);
      return;
    }

    try {
      // Ensure roleId is a number when passing to the API function
      const dataToSend = {
        userId: checkData.userId,
        roleId: parseInt(checkData.roleId)
      };
      const response = await hasRole(dataToSend);
      setResult(response);
    } catch (err) {
      if (err.message === 'Please login to perform this action') {
        navigate('/login');
      } else {
        setError(err.response?.data?.message || 'Failed to check role. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const getUserName = (userId) => {
    const user = users.find(u => u._id === userId);
    return user ? `${user.name || user.email || user.username}` : userId;
  };

  const getRoleName = (roleId) => {
    const role = roles.find(r => r.id === parseInt(roleId));
    return role ? role.name : `Role ID: ${roleId}`;
  };

  return (
    <div className="flex justify-center min-h-screen bg-gray-100">
      <div className="w-full max-w-md p-8 m-4 bg-white rounded-lg shadow-md">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-semibold">Check User Role</h2>
          <button 
            onClick={handleRefresh}
            className="px-3 py-1 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 flex items-center"
            disabled={dataLoading}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {dataLoading ? "Loading..." : "Refresh"}
          </button>
        </div>
        
        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">
            {error}
          </div>
        )}
        
        {result !== null && (
          <div className={`mb-4 p-4 rounded ${result.hasRole ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
            <p className="font-semibold">
              {result.hasRole 
                ? `User has the role "${getRoleName(checkData.roleId)}".` 
                : `User does not have the role "${getRoleName(checkData.roleId)}".`}
            </p>
            <p className="text-sm mt-1">
              User: {getUserName(checkData.userId)}
            </p>
          </div>
        )}
        
        {dataLoading ? (
          <div className="flex justify-center p-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label htmlFor="userId" className="block text-sm font-medium text-gray-700 mb-1">
                Select User*
              </label>
              <select
                id="userId"
                name="userId"
                value={checkData.userId}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                required
              >
                <option value="">Select a user</option>
                {users.map(user => (
                  <option key={user._id} value={user._id}>
                    {user.name || user.email || user.username}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="mb-6">
              <label htmlFor="roleId" className="block text-sm font-medium text-gray-700 mb-1">
                Select Role*
              </label>
              <select
                id="roleId"
                name="roleId"
                value={checkData.roleId}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                required
              >
                <option value="">Select a role</option>
                {roles.map(role => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
              {roles.length === 0 && !dataLoading && (
                <p className="mt-2 text-xs text-orange-600">
                  No roles found. Please create a role first or refresh the list.
                </p>
              )}
            </div>
            
            <button
              type="submit"
              className="w-full p-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={loading}
            >
              {loading ? "Checking..." : "Check Role"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default CheckRole; 
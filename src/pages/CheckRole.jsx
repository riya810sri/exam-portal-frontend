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

  useEffect(() => {
    const fetchData = async () => {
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
      }
    };
    fetchData();
  }, [navigate]);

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
      // Ensure roleId is a number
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
    return user ? `${user.name || user.email}` : userId;
  };

  const getRoleName = (roleId) => {
    const role = roles.find(r => r.id === parseInt(roleId));
    return role ? role.name : `Role ID: ${roleId}`;
  };

  return (
    <div className="flex justify-center min-h-screen bg-gray-100">
      <div className="w-full max-w-md p-8 m-4 bg-white rounded-lg shadow-md">
        <h2 className="text-2xl font-semibold text-center mb-6">Check User Role</h2>
        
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
                  {user.name || user.email}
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
          </div>
          
          <button
            type="submit"
            className="w-full p-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={loading}
          >
            {loading ? "Checking..." : "Check Role"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CheckRole; 
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { assignRole, getUsers, getRoles } from '../api/rolesApi';

const AssignRole = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    userId: '',
    roleId: ''
  });
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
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
    setFormData(prev => ({
      ...prev,
      [name]: name === 'roleId' ? parseInt(value) : value
    }));
    setSuccess('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccess('');
    setError('');

    if (!formData.userId || !formData.roleId) {
      setError('Please select both user and role');
      setLoading(false);
      return;
    }

    try {
      await assignRole(formData);
      setSuccess('Role assigned successfully!');
      setFormData({ userId: '', roleId: '' });
    } catch (err) {
      if (err.message === 'Please login to perform this action') {
        navigate('/login');
      } else {
        setError(err.response?.data?.message || 'Failed to assign role. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center min-h-screen bg-gray-100">
      <div className="w-full max-w-md p-8 m-4 bg-white rounded-lg shadow-md">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-semibold">Assign Role to User</h2>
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
        
        {success && (
          <div className="mb-4 p-3 bg-green-100 text-green-700 rounded">
            {success}
          </div>
        )}
        
        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">
            {error}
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
                value={formData.userId}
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
                value={formData.roleId}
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
              {loading ? "Assigning..." : "Assign Role"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default AssignRole; 
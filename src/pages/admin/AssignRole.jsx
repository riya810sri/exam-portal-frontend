import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { assignRole, getUsers, getRoles } from '../../api/rolesApi';

const AssignRole = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [formData, setFormData] = useState({
    userId: '',
    roleId: '',
    rolename: '',
    role: '' // Add role field for backend compatibility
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
      console.log('Fetched users:', usersData);
      console.log('Fetched roles:', rolesData);
      
      // Handle different response formats
      setUsers(Array.isArray(usersData) ? usersData : usersData.users || []);
      setRoles(Array.isArray(rolesData) ? rolesData : rolesData.roles || []);
    } catch (err) {
      console.error('Error fetching data:', err);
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

  // Handle URL parameters for pre-selecting user
  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const userId = urlParams.get('userId');
    if (userId) {
      setFormData(prev => ({
        ...prev,
        userId: userId
      }));
    }
  }, [location.search]);

  // Add a refresh button to manually refetch roles
  const handleRefresh = (e) => {
    e.preventDefault();
    fetchData();
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    if (name === 'roleId') {
      // Find the selected role to get both roleId and rolename
      const selectedRole = roles.find(role => role.id === parseInt(value));
      setFormData(prev => ({
        ...prev,
        roleId: parseInt(value),
        rolename: selectedRole ? selectedRole.name : '',
        role: selectedRole ? selectedRole.name : '' // Add role field for backend
      }));
      console.log('Selected role:', selectedRole);
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
    
    setSuccess('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccess('');
    setError('');

    if (!formData.userId || !formData.roleId || !formData.role) {
      setError('Please select both user and role');
      setLoading(false);
      return;
    }

    try {
      console.log('Form data before submission:', formData);
      
      // Create payload with all necessary fields
      const payload = {
        userId: formData.userId,
        roleId: formData.roleId,
        role: formData.role, // Role name as string
        rolename: formData.rolename // Additional role name field
      };
      
      console.log('Assigning role with payload:', payload);
      const response = await assignRole(payload);
      console.log('Assignment response:', response);
      
      // Handle different response formats
      if (response.success || response.message?.includes('successfully')) {
        const successMessage = response.message || 'Role assigned successfully!';
        setSuccess(successMessage);
        setFormData({ userId: '', roleId: '', rolename: '', role: '' });
      } else {
        throw new Error(response.message || 'Failed to assign role');
      }
    } catch (err) {
      console.error('Error assigning role:', err);
      if (err.message === 'Please login to perform this action') {
        navigate('/login');
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err.response?.data?.error) {
        // Handle validation errors specifically
        setError(err.response.data.error);
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('Failed to assign role. Please try again.');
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
              {formData.rolename && (
                <p className="mt-2 text-sm text-blue-600">
                  Selected role: {formData.rolename}
                </p>
              )}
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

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
        <h2 className="text-2xl font-semibold text-center mb-6">Assign Role to User</h2>
        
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
          </div>
          
          <button
            type="submit"
            className="w-full p-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={loading}
          >
            {loading ? "Assigning..." : "Assign Role"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AssignRole; 
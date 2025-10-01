import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createRole } from '../../api/rolesApi';

const CreateRole = () => {
  const navigate = useNavigate();
  const [roleData, setRoleData] = useState({
    id: '',
    name: '',
    description: ''
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setRoleData(prev => ({
      ...prev,
      [name]: name === 'id' ? parseInt(value) || '' : value
    }));
    // Reset messages when inputs change
    setSuccess('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccess('');
    setError('');

    // Validate required fields
    if (!roleData.id || !roleData.name) {
      setError('Role ID and name are required');
      setLoading(false);
      return;
    }

    try {
      console.log('Creating role with data:', roleData);
      const response = await createRole(roleData);
      console.log('Create role response:', response);
      
      // Handle different response formats
      if (response.success || response.message?.includes('successfully')) {
        // Set success message
        const successMessage = response.message || `Role "${roleData.name}" created successfully!`;
        setSuccess(successMessage);
        
        // Reset form
        setRoleData({ id: '', name: '', description: '' });
        
        // Redirect to assign role page after a short delay to show success message
        setTimeout(() => {
          navigate('/assign-role');
        }, 1500);
      } else {
        throw new Error(response.message || 'Failed to create role');
      }
    } catch (err) {
      console.error('Error creating role:', err);
      
      // Handle different error types
      if (err.message === 'Please login to perform this action') {
        navigate('/login');
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('Failed to create role. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center min-h-screen bg-gray-100">
      <div className="w-full max-w-md p-8 m-4 bg-white rounded-lg shadow-md">
        <h2 className="text-2xl font-semibold text-center mb-6">Create New Role</h2>
        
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
            <label htmlFor="id" className="block text-sm font-medium text-gray-700 mb-1">
              Role ID*
            </label>
            <input
              type="number"
              id="id"
              name="id"
              value={roleData.id}
              onChange={handleChange}
              className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
              placeholder="Enter role ID (e.g., 1 for Admin, 2 for User)"
              required
            />
          </div>

          <div className="mb-4">
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
              Role Name*
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={roleData.name}
              onChange={handleChange}
              className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
              placeholder="Enter role name"
              required
            />
          </div>
          
          <div className="mb-6">
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              value={roleData.description}
              onChange={handleChange}
              className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
              placeholder="Describe the role's permissions and responsibilities"
              rows="3"
            ></textarea>
          </div>
          
          <button
            type="submit"
            className="w-full p-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={loading}
          >
            {loading ? "Creating..." : "Create Role"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateRole; 

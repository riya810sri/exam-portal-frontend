import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllUsersWithRoles, getUserWithRoles } from '../../api/rolesApi';

const UserRolesManagement = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [viewMode, setViewMode] = useState('all'); // 'all', 'with-roles', 'without-roles', 'admins'
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('username'); // 'username', 'email', 'roleCount', 'createdAt'
  const [sortOrder, setSortOrder] = useState('asc'); // 'asc', 'desc'

  const fetchAllUsersWithRoles = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getAllUsersWithRoles();
      console.log('All users with roles response:', response);
      
      if (response.success && response.data) {
        setUsers(response.data);
      } else {
        setUsers([]);
      }
    } catch (err) {
      console.error('Error fetching users with roles:', err);
      if (err.message === 'Please login to perform this action') {
        navigate('/login');
      } else if (err.message.includes('500') || err.message.includes('Internal Server Error')) {
        setError('Server error: The backend API might not be properly configured for role management. Please contact your administrator.');
      } else {
        setError(err.message || 'Failed to load users with roles');
      }
    } finally {
      setLoading(false);
    }
  };

  const viewUserDetails = async (userId) => {
    try {
      const response = await getUserWithRoles(userId);
      console.log('User details response:', response);
      setSelectedUser(response.data);
    } catch (err) {
      console.error('Error fetching user details:', err);
      setError(err.message || 'Failed to load user details');
    }
  };

  useEffect(() => {
    fetchAllUsersWithRoles();
  }, [navigate]);

  // Filter users based on view mode and search term
  const filteredUsers = users.filter(userItem => {
    const user = userItem.user;
    const matchesSearch = 
      user.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.lastName?.toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;

    switch (viewMode) {
      case 'with-roles':
        return userItem.hasAnyRole;
      case 'without-roles':
        return !userItem.hasAnyRole;
      case 'admins':
        return user.isAdmin;
      default:
        return true;
    }
  });

  // Sort users
  const sortedUsers = [...filteredUsers].sort((a, b) => {
    let aValue, bValue;
    
    switch (sortBy) {
      case 'username':
        aValue = a.user.username || '';
        bValue = b.user.username || '';
        break;
      case 'email':
        aValue = a.user.email || '';
        bValue = b.user.email || '';
        break;
      case 'roleCount':
        aValue = a.roleCount;
        bValue = b.roleCount;
        break;
      case 'createdAt':
        aValue = new Date(a.user.createdAt);
        bValue = new Date(b.user.createdAt);
        break;
      default:
        aValue = a.user.username || '';
        bValue = b.user.username || '';
    }

    if (sortOrder === 'asc') {
      return aValue > bValue ? 1 : -1;
    } else {
      return aValue < bValue ? 1 : -1;
    }
  });

  const getRoleBadgeColor = (roleName) => {
    const colors = {
      'admin': 'bg-red-100 text-red-800',
      'moderator': 'bg-purple-100 text-purple-800',
      'user': 'bg-blue-100 text-blue-800',
      'guest': 'bg-gray-100 text-gray-800',
    };
    return colors[roleName.toLowerCase()] || 'bg-green-100 text-green-800';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">User Roles Management</h1>
              <p className="text-gray-600 mt-1">
                Manage users and their role assignments ({users.length} total users)
              </p>
            </div>
            <button
              onClick={fetchAllUsersWithRoles}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
              disabled={loading}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>

          {/* Controls */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Search Users</label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name, email..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* View Mode */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Filter by</label>
              <select
                value={viewMode}
                onChange={(e) => setViewMode(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Users</option>
                <option value="with-roles">Users with Roles</option>
                <option value="without-roles">Users without Roles</option>
                <option value="admins">Admin Users</option>
              </select>
            </div>

            {/* Sort By */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sort by</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="username">Username</option>
                <option value="email">Email</option>
                <option value="roleCount">Role Count</option>
                <option value="createdAt">Created Date</option>
              </select>
            </div>

            {/* Sort Order */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Order</label>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </select>
            </div>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex justify-center items-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            <span className="ml-2">Loading users...</span>
          </div>
        )}

        {/* Users Grid */}
        {!loading && (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {sortedUsers.map((userItem) => (
              <div key={userItem.user.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                {/* User Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold text-lg">
                      {userItem.user.firstName?.charAt(0) || userItem.user.username?.charAt(0) || 'U'}
                    </div>
                    <div className="ml-3">
                      <h3 className="font-semibold text-gray-900">
                        {userItem.user.firstName && userItem.user.lastName 
                          ? `${userItem.user.firstName} ${userItem.user.lastName}`
                          : userItem.user.username}
                      </h3>
                      <p className="text-sm text-gray-600">{userItem.user.email}</p>
                    </div>
                  </div>
                  
                  {/* Admin Badge */}
                  {userItem.user.isAdmin && (
                    <span className="bg-red-100 text-red-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                      Admin
                    </span>
                  )}
                </div>

                {/* User Info */}
                <div className="mb-4">
                  <div className="text-sm text-gray-600 mb-2">
                    <span className="font-medium">Username:</span> {userItem.user.username}
                  </div>
                  <div className="text-sm text-gray-600 mb-2">
                    <span className="font-medium">User Role:</span> {userItem.user.userRole}
                  </div>
                  <div className="text-sm text-gray-600">
                    <span className="font-medium">Created:</span> {formatDate(userItem.user.createdAt)}
                  </div>
                </div>

                {/* Role Information */}
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-gray-900">Assigned Roles</h4>
                    <span className="bg-gray-100 text-gray-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                      {userItem.roleCount} roles
                    </span>
                  </div>
                  
                  {userItem.assignedRoles.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {userItem.assignedRoles.map((role) => (
                        <span
                          key={role.id}
                          className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${getRoleBadgeColor(role.name)}`}
                          title={role.description}
                        >
                          {role.name}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 italic">No roles assigned</p>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-2">
                  <button
                    onClick={() => viewUserDetails(userItem.user.id)}
                    className="flex-1 px-3 py-2 bg-blue-50 text-blue-700 rounded-md hover:bg-blue-100 text-sm font-medium"
                  >
                    View Details
                  </button>
                  <button
                    onClick={() => navigate(`/assign-role?userId=${userItem.user.id}`)}
                    className="flex-1 px-3 py-2 bg-green-50 text-green-700 rounded-md hover:bg-green-100 text-sm font-medium"
                  >
                    Manage Roles
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && sortedUsers.length === 0 && (
          <div className="text-center py-12">
            <div className="w-24 h-24 mx-auto mb-4 text-gray-300">
              <svg fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No users found</h3>
            <p className="text-gray-600">
              {searchTerm ? 'Try adjusting your search criteria.' : 'No users match the current filter.'}
            </p>
          </div>
        )}

        {/* User Details Modal */}
        {selectedUser && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold text-gray-900">User Details</h2>
                  <button
                    onClick={() => setSelectedUser(null)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                {/* User Information */}
                <div className="bg-gray-50 rounded-lg p-4 mb-6">
                  <h3 className="font-semibold text-gray-900 mb-3">User Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-sm font-medium text-gray-600">ID:</span>
                      <p className="text-sm text-gray-900 break-all">{selectedUser.user.id}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-600">Username:</span>
                      <p className="text-sm text-gray-900">{selectedUser.user.username}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-600">Email:</span>
                      <p className="text-sm text-gray-900">{selectedUser.user.email}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-600">Full Name:</span>
                      <p className="text-sm text-gray-900">
                        {selectedUser.user.firstName && selectedUser.user.lastName 
                          ? `${selectedUser.user.firstName} ${selectedUser.user.lastName}`
                          : 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-600">Admin Status:</span>
                      <p className="text-sm">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          selectedUser.user.isAdmin 
                            ? 'bg-red-100 text-red-800' 
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {selectedUser.user.isAdmin ? 'Admin' : 'Regular User'}
                        </span>
                      </p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-600">User Role:</span>
                      <p className="text-sm text-gray-900">{selectedUser.user.userRole}</p>
                    </div>
                    <div className="col-span-2">
                      <span className="text-sm font-medium text-gray-600">Created At:</span>
                      <p className="text-sm text-gray-900">{formatDate(selectedUser.user.createdAt)}</p>
                    </div>
                  </div>
                </div>

                {/* Assigned Roles */}
                <div className="bg-blue-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 mb-3">
                    Assigned Roles ({selectedUser.roleCount})
                  </h3>
                  {selectedUser.assignedRoles.length > 0 ? (
                    <div className="space-y-3">
                      {selectedUser.assignedRoles.map((role) => (
                        <div key={role.id} className="bg-white rounded-md p-3 border">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-medium text-gray-900">{role.name}</h4>
                            <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                              ID: {role.id}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600">{role.description}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-600 italic">No roles assigned to this user</p>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    onClick={() => setSelectedUser(null)}
                    className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
                  >
                    Close
                  </button>
                  <button
                    onClick={() => {
                      setSelectedUser(null);
                      navigate(`/assign-role?userId=${selectedUser.user.id}`);
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    Manage Roles
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserRolesManagement;

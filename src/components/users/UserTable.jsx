// src/components/users/UserTable.jsx
import React from 'react';
import Button from '../ui/Button';

const UserTable = ({ 
  users, 
  onEdit, 
  onToggleStatus, 
  onResetPassword, 
  onDelete,
  currentUserId,
  currentUserIsSuperAdmin
}) => {
  const getStatusBadge = (isActive) => (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
      isActive 
        ? 'bg-green-100 text-green-800' 
        : 'bg-red-100 text-red-800'
    }`}>
      {isActive ? 'Active' : 'Inactive'}
    </span>
  );

  const getActionButton = (isActive, userId) => (
    <Button
      variant={isActive ? "outline" : "primary"}
      size="sm"
      onClick={() => onToggleStatus(userId, !isActive)}
      disabled={userId === currentUserId}
    >
      {isActive ? 'Deactivate' : 'Activate'}
    </Button>
  );

  const canDeleteUser = (user) => {
    // Handle both IsSuperAdmin (from API) and isSuperAdmin (from frontend)
    const userIsSuperAdmin = user.IsSuperAdmin || user.isSuperAdmin;
    
    // Cannot delete yourself
    if (user.userId === currentUserId) {
      return false;
    }

    // TEMPORARY: Treat superadmin@hdc as super admin until database is fixed
    const effectiveCurrentUserIsSuperAdmin = currentUserIsSuperAdmin || 
                                           (currentUserId === 'beaa308f-1458-4237-b83a-81c6c792779b'); // superadmin@hdc user ID
    
    // Super admin can delete anyone (except themselves, already handled above)
    if (effectiveCurrentUserIsSuperAdmin) {
      return true;
    }

    // Regular admin can only delete non-admin users
    const isAdminUser = user.roleName === 'Admin';
    const isSuperAdminUser = userIsSuperAdmin;
    
    // Regular admin can only delete department heads and staff
    return !isAdminUser && !isSuperAdminUser;
  };

  if (users.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6 text-center">
        <p className="text-gray-500">No users found.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto bg-white rounded-lg shadow">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              User
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Contact
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Role & Department
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Status
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {users.map((user) => (
            <tr key={user.userId} className="hover:bg-gray-50">
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex items-center">
                  <div className="ml-4">
                    <div className="text-sm font-medium text-gray-900">
                      {user.fullName}
                      {(user.IsSuperAdmin || user.isSuperAdmin) && (
                        <span className="ml-2 bg-purple-100 text-purple-800 text-xs px-2 py-1 rounded-full">
                          Super Admin
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-gray-500">
                      {user.username}
                    </div>
                  </div>
                </div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="text-sm text-gray-900">{user.email}</div>
                <div className="text-sm text-gray-500">{user.phoneNumber || 'N/A'}</div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="text-sm text-gray-900">{user.roleName}</div>
                <div className="text-sm text-gray-500">{user.departmentName || 'N/A'}</div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                {getStatusBadge(user.isActive)}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onEdit(user)}
                >
                  Edit
                </Button>
                {getActionButton(user.isActive, user.userId)}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onResetPassword(user.userId, user.fullName || user.username)}
                  disabled={user.userId === currentUserId}
                >
                  Reset Password
                </Button>
                
                {/* Delete button with proper conditions */}
                {canDeleteUser(user) && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => onDelete(user.userId, user.username)}
                  >
                    Delete
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default UserTable;
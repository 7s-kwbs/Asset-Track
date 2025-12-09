// src/pages/admin/User_Management.jsx
import React, { useState, useEffect } from 'react';
import UserTable from '../../components/users/UserTable';
import UserModal from '../../components/users/UserModal';
import PasswordModal from '../../components/PasswordModal';
import Button from '../../components/ui/Button';
import { userService } from '../../services/userService';
import { departmentApi } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { toast } from 'react-toastify';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [roles, setRoles] = useState([]);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [tempPasswordData, setTempPasswordData] = useState({ password: '', userName: '' });
  const [editingUser, setEditingUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);
  const { user: currentUser, isSuperAdmin } = useAuth();

  useEffect(() => {
    fetchUsers();
    fetchDepartments();
    fetchRoles();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await userService.getUsers();
      setUsers(response.data);
    } catch (error) {
      toast.error(error.userMessage || 'Failed to fetch users');
      console.error('Error fetching users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      setDepartmentsLoading(true);
      const response = await departmentApi.getAllDepartments();
      setDepartments(response.data);
    } catch (error) {
      toast.error(error.userMessage || 'Failed to fetch departments');
      console.error('Error fetching departments:', error);
      setDepartments([]);
    } finally {
      setDepartmentsLoading(false);
    }
  };

  const fetchRoles = async () => {
    setRoles([
      { roleId: 1, roleName: 'Admin' },
      { roleId: 2, roleName: 'DepartmentHead' },
      { roleId: 3, roleName: 'Staff' }
    ]);
  };

  const handleCreateUser = async (userData) => {
    try {
      const response = await userService.createUser(userData);
      setTempPasswordData({
        password: response.data.tempPassword,
        userName: userData.username
      });
      setIsPasswordModalOpen(true);
      setIsUserModalOpen(false);
      fetchUsers();
    } catch (error) {
      toast.error(error.userMessage || 'Failed to create user');
      console.error('Error creating user:', error);
    }
  };

  const handleUpdateUser = async (userData) => {
    try {
      await userService.updateUser(editingUser.userId, userData);
      toast.success('User updated successfully!');
      setIsUserModalOpen(false);
      setEditingUser(null);
      fetchUsers();
    } catch (error) {
      toast.error(error.userMessage || 'Failed to update user');
      console.error('Error updating user:', error);
    }
  };

  const handleToggleStatus = async (userId, isActive) => {
    try {
      await userService.toggleUserStatus(userId, isActive);
      toast.success(`User ${isActive ? 'activated' : 'deactivated'} successfully!`);
      fetchUsers();
    } catch (error) {
      toast.error(error.userMessage || 'Failed to update user status');
      console.error('Error toggling user status:', error);
    }
  };

  const handleResetPassword = async (userId, userName) => {
    try {
      const response = await userService.resetUserPassword(userId);
      setTempPasswordData({
        password: response.data.tempPassword,
        userName: userName
      });
      setIsPasswordModalOpen(true);
    } catch (error) {
      toast.error(error.userMessage || 'Failed to reset password');
      console.error('Error resetting password:', error);
    }
  };

  const handleDeleteUser = async (userId, userName) => {
    if (window.confirm(`Are you sure you want to delete user ${userName}? This action cannot be undone.`)) {
      try {
        await userService.deleteUser(userId);
        toast.success('User deleted successfully!');
        fetchUsers();
      } catch (error) {
        toast.error(error.userMessage || 'Failed to delete user');
        console.error('Error deleting user:', error);
      }
    }
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    setIsUserModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsUserModalOpen(false);
    setEditingUser(null);
  };

  const handleClosePasswordModal = () => {
    setIsPasswordModalOpen(false);
    setTempPasswordData({ password: '', userName: '' });
  };

  if (loading || departmentsLoading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>;
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
        <Button onClick={() => setIsUserModalOpen(true)}>
          Add New User
        </Button>
      </div>

      <UserTable
        users={users}
        onEdit={handleEdit}
        onToggleStatus={handleToggleStatus}
        onResetPassword={handleResetPassword}
        onDelete={handleDeleteUser}
        currentUserId={currentUser?.userId}
        currentUserIsSuperAdmin={isSuperAdmin}
      />

      <UserModal
        isOpen={isUserModalOpen}
        onClose={handleCloseModal}
        user={editingUser}
        onSubmit={editingUser ? handleUpdateUser : handleCreateUser}
        departments={departments}
        roles={roles}
        isEditing={!!editingUser}
      />

      <PasswordModal
        isOpen={isPasswordModalOpen}
        onClose={handleClosePasswordModal}
        tempPassword={tempPasswordData.password}
        userName={tempPasswordData.userName}
      />
    </div>
  );
};

export default UserManagement;
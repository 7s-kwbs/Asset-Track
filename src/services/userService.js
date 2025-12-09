// src/services/userService.js
import { userApi } from './api';

export const userService = {
  // Get all users
  getUsers: () => userApi.getAllUsers(),
  
  // Get user by ID
  getUserById: (userId) => userApi.getUserById(userId),
  
  // Create new user
  createUser: (userData) => userApi.createUser(userData),
  
  // Update user
  updateUser: (userId, userData) => userApi.updateUser(userId, userData),
  
  // Toggle user status
  toggleUserStatus: (userId, isActive) => userApi.toggleUserStatus(userId, isActive),
  
  // Reset user password
  resetUserPassword: (userId) => userApi.resetUserPassword(userId),
  
  // Delete user - FIXED: use userApi instead of api
  deleteUser: (userId) => userApi.deleteUser(userId),

  // Get users by department
  getUsersByDepartment: (departmentId) => userApi.getUsersByDepartment(departmentId),
  
  // Get current department head's department users
  getMyDepartmentUsers: () => userApi.getMyDepartmentUsers()
};
// src/services/profileService.js
import { userApi } from './api';

export const profileService = {
  // Get current user info (we'll use the user from AuthContext)
  
  // Update current user
  updateProfile: (userId, userData) => userApi.updateUser(userId, userData),
  
  // Change password (already exists in authApi)
};
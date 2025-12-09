// src/utils/roleHelpers.js
export const roleDisplayNames = {
  Admin: "Administrator",
  DepartmentHead: "Department Head",
  Staff: "Staff Member",
  // Add other roles as needed
};

// Helper function to get display name for a role
export const getRoleDisplayName = (role) => {
  return roleDisplayNames[role] || role;
};

// Role validation and checking utilities
export const isAdmin = (role) => role === 'Admin';
export const isDepartmentHead = (role) => role === 'DepartmentHead';
export const isStaff = (role) => role === 'Staff';

// Role hierarchy checking
export const hasHigherPrivilege = (userRole, compareRole) => {
  const roleHierarchy = ['Staff', 'DepartmentHead', 'Admin'];
  return roleHierarchy.indexOf(userRole) >= roleHierarchy.indexOf(compareRole);
};

export default {
  roleDisplayNames,
  getRoleDisplayName,
  isAdmin,
  isDepartmentHead,
  isStaff,
  hasHigherPrivilege
};
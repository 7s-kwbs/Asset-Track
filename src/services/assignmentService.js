// src/services/assignmentService.js
import api from './api';
import { assignmentApi } from './api'; // Add this import

export const assignmentService = {
  // Get all assignments
  getAssignments: () => {
    return api.get('/AssetAssignment');
  },

  // Get assignment by ID
  getAssignmentById: (assignmentId) => {
    return api.get(`/AssetAssignment/${assignmentId}`);
  },

  // Assign asset to user
  assignAsset: (assignmentData) => {
    return api.post('/AssetAssignment/assign', assignmentData);
  },

  // Unassign asset
  unassignAsset: (assignmentId) => {
    return api.delete(`/AssetAssignment/unassign/${assignmentId}`);
  },

  // Get department assignments
  getDepartmentAssignments: () => assignmentApi.getDepartmentAssignments() // FIXED: Use assignmentApi
};

export default assignmentService;
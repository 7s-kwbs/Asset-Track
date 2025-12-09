// src/services/departmentService.js
import { departmentApi } from './api';

export const departmentService = {
  // Get all departments
  getDepartments: () => departmentApi.getAllDepartments(),
  
  // Get department by ID
  getDepartment: (id) => departmentApi.getDepartmentById(id),
  
  // Create new department
  createDepartment: (departmentData) => departmentApi.createDepartment(departmentData),
  
  // Update department
  updateDepartment: (id, departmentData) => departmentApi.updateDepartment(id, departmentData),
  
  // Delete department
  deleteDepartment: (id) => departmentApi.deleteDepartment(id)
};
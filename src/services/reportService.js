// src/services/reportService.js
import { reportApi } from './api';

// Change this from named export to default export
const reportService = {
  // Inventory Report
  getInventoryReport: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.status) params.append('status', filters.status);
    if (filters.departmentId) params.append('departmentId', filters.departmentId);
    if (filters.fromDate) params.append('fromDate', filters.fromDate);
    if (filters.toDate) params.append('toDate', filters.toDate);

    return reportApi.getInventoryReport(params);
  },

  // Assignment Report
  getAssignmentReport: (departmentId) => {
    const params = new URLSearchParams();
    if (departmentId) params.append('departmentId', departmentId);

    return reportApi.getAssignmentReport(params);
  },

  // Disposal Report
  getDisposalReport: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.departmentId) params.append('departmentId', filters.departmentId);
    if (filters.fromDate) params.append('fromDate', filters.fromDate);
    if (filters.toDate) params.append('toDate', filters.toDate);

    return reportApi.getDisposalReport(params);
  },

  // Graphical Summary
  getGraphicalSummary: () => reportApi.getGraphicalSummary(),

  // Export Reports
  exportInventoryReport: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.format) params.append('format', filters.format);
    if (filters.status) params.append('status', filters.status);
    if (filters.departmentId) params.append('departmentId', filters.departmentId);
    if (filters.fromDate) params.append('fromDate', filters.fromDate);
    if (filters.toDate) params.append('toDate', filters.toDate);

    return reportApi.exportInventoryReport(params);
  },

  exportAssignmentReport: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.format) params.append('format', filters.format);
    if (filters.departmentId) params.append('departmentId', filters.departmentId);

    return reportApi.exportAssignmentReport(params);
  },

  exportDisposalReport: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.format) params.append('format', filters.format);
    if (filters.departmentId) params.append('departmentId', filters.departmentId);
    if (filters.fromDate) params.append('fromDate', filters.fromDate);
    if (filters.toDate) params.append('toDate', filters.toDate);

    return reportApi.exportDisposalReport(params);
  }
};

// Export as default instead of named export
export default reportService;
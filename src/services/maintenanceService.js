// src/services/maintenanceService.js
import api from './api';

export const maintenanceService = {
  // Get all maintenance schedules
  getAllMaintenanceSchedules: () => api.get('/MaintenanceSchedule'),

  // Get maintenance schedule by ID
  getMaintenanceScheduleById: (id) => api.get(`/MaintenanceSchedule/${id}`),

  // Create new maintenance schedule
  createMaintenanceSchedule: (data) => api.post('/MaintenanceSchedule', data),

  // Approve maintenance schedule
  approveMaintenance: (id) => api.put(`/MaintenanceSchedule/approve/${id}`),

  // Start maintenance
  startMaintenance: (id) => api.put(`/MaintenanceSchedule/start/${id}`),

  // Complete maintenance
  completeMaintenance: (id, data) => api.put(`/MaintenanceSchedule/complete/${id}`, data),

  // NEW: Close maintenance process
  closeMaintenanceProcess: (id, data) => api.put(`/MaintenanceSchedule/close/${id}`, data),

  // NEW: Revise maintenance schedule
  reviseMaintenance: (id, data) => api.put(`/MaintenanceSchedule/revise/${id}`, data),

  // Cancel maintenance (updated to use string directly)
  cancelMaintenance: (id, reason) => api.put(`/MaintenanceSchedule/cancel/${id}`, { cancellationReason: reason }),
  
  // Get maintenance by asset ID
  getMaintenanceByAssetId: (assetId) => api.get(`/MaintenanceSchedule/asset/${assetId}`),

  // Get upcoming maintenance
  getUpcomingMaintenance: (days = 7) => api.get(`/MaintenanceSchedule/upcoming?days=${days}`),

  // NEW: Delete maintenance record
  deleteMaintenance: (id, data) => api.delete(`/MaintenanceSchedule/${id}`, { data }),

  // Get overdue maintenance
  getOverdueMaintenance: () => api.get('/MaintenanceSchedule/overdue'),

  // Get maintenance by status
  getMaintenanceByStatus: (status) => api.get(`/MaintenanceSchedule/status/${status}`),

  // NEW: Get maintenance awaiting closure
  getMaintenanceAwaitingClosure: () => api.get('/MaintenanceSchedule/awaiting-closure'),

  // Get maintenance statistics
  getMaintenanceStats: () => api.get('/MaintenanceSchedule/stats'),

  // NEW: Get maintenance dashboard data
  getMaintenanceDashboard: () => api.get('/MaintenanceSchedule/dashboard'),

  // Get maintenance by department
  getMaintenanceByDepartment: (departmentId) => api.get(`/MaintenanceSchedule/department/${departmentId}`),

  // Get my department maintenance (for DepartmentHead)
  getMyDepartmentMaintenance: () => api.get('/MaintenanceSchedule/my-department'),

  // Get department stats
  getDepartmentStats: (departmentId) => api.get(`/MaintenanceSchedule/department/${departmentId}/stats`),

  // Get my department stats
  getMyDepartmentStats: () => api.get('/MaintenanceSchedule/my-department/stats')
};

// Export maintenance constants for use in components
export const MAINTENANCE_CONSTANTS = {
  STATUS: {
    PENDING: 'Pending',
    APPROVED: 'Approved',
    SCHEDULED: 'Scheduled',
    IN_PROGRESS: 'InProgress',
    COMPLETED: 'Completed',
    CLOSED: 'Closed',
    CANCELLED: 'Cancelled',
    OVERDUE: 'Overdue'
  },
  TYPE: {
    PREVENTIVE: 'Preventive',
    CORRECTIVE: 'Corrective',
    PREDICTIVE: 'Predictive',
    EMERGENCY: 'Emergency'
  },
  PRIORITY: {
    LOW: 'Low',
    MEDIUM: 'Medium',
    HIGH: 'High',
    CRITICAL: 'Critical'
  }
};

// Helper functions for maintenance status
export const maintenanceHelpers = {
  // Get status display name
  getStatusDisplayName: (status) => {
    switch (status) {
      case MAINTENANCE_CONSTANTS.STATUS.IN_PROGRESS: return 'In Progress';
      case MAINTENANCE_CONSTANTS.STATUS.COMPLETED: return 'Completed (Awaiting Closure)';
      case MAINTENANCE_CONSTANTS.STATUS.CLOSED: return 'Process Closed';
      case MAINTENANCE_CONSTANTS.STATUS.SCHEDULED: return 'Scheduled';
      case MAINTENANCE_CONSTANTS.STATUS.APPROVED: return 'Approved';
      case MAINTENANCE_CONSTANTS.STATUS.PENDING: return 'Pending';
      case MAINTENANCE_CONSTANTS.STATUS.CANCELLED: return 'Cancelled';
      case MAINTENANCE_CONSTANTS.STATUS.OVERDUE: return 'Overdue';
      default: return status;
    }
  },

  // Get status badge class
  getStatusBadgeClass: (status) => {
    switch (status) {
      case MAINTENANCE_CONSTANTS.STATUS.PENDING: return 'bg-yellow-100 text-yellow-800';
      case MAINTENANCE_CONSTANTS.STATUS.APPROVED: return 'bg-blue-100 text-blue-800';
      case MAINTENANCE_CONSTANTS.STATUS.SCHEDULED: return 'bg-indigo-100 text-indigo-800';
      case MAINTENANCE_CONSTANTS.STATUS.IN_PROGRESS: return 'bg-orange-100 text-orange-800';
      case MAINTENANCE_CONSTANTS.STATUS.COMPLETED: return 'bg-green-100 text-green-800';
      case MAINTENANCE_CONSTANTS.STATUS.CLOSED: return 'bg-purple-100 text-purple-800';
      case MAINTENANCE_CONSTANTS.STATUS.CANCELLED: return 'bg-red-100 text-red-800';
      case MAINTENANCE_CONSTANTS.STATUS.OVERDUE: return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  },

  // Get priority badge class
  getPriorityBadgeClass: (priority) => {
    switch (priority) {
      case MAINTENANCE_CONSTANTS.PRIORITY.LOW: return 'bg-gray-100 text-gray-800';
      case MAINTENANCE_CONSTANTS.PRIORITY.MEDIUM: return 'bg-blue-100 text-blue-800';
      case MAINTENANCE_CONSTANTS.PRIORITY.HIGH: return 'bg-orange-100 text-orange-800';
      case MAINTENANCE_CONSTANTS.PRIORITY.CRITICAL: return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  },

  // Get type badge class
  getTypeBadgeClass: (type) => {
    switch (type) {
      case MAINTENANCE_CONSTANTS.TYPE.PREVENTIVE: return 'bg-green-100 text-green-800';
      case MAINTENANCE_CONSTANTS.TYPE.CORRECTIVE: return 'bg-blue-100 text-blue-800';
      case MAINTENANCE_CONSTANTS.TYPE.PREDICTIVE: return 'bg-purple-100 text-purple-800';
      case MAINTENANCE_CONSTANTS.TYPE.EMERGENCY: return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  },

  // Check if maintenance can be started
  canStart: (maintenance, user) => {
    const allowedStatuses = [
      MAINTENANCE_CONSTANTS.STATUS.APPROVED,
      MAINTENANCE_CONSTANTS.STATUS.SCHEDULED
    ];
    return allowedStatuses.includes(maintenance.status) && 
           (user.role === 'Admin' || user.role === 'DepartmentHead' || user.role === 'Staff');
  },

  // Check if maintenance can be completed
  canComplete: (maintenance, user) => {
    const allowedStatuses = [
      MAINTENANCE_CONSTANTS.STATUS.IN_PROGRESS,
      MAINTENANCE_CONSTANTS.STATUS.SCHEDULED
    ];
    return allowedStatuses.includes(maintenance.status) &&
           (user.role === 'Admin' || user.role === 'DepartmentHead' || 
            (user.role === 'Staff' && maintenance.requestedByUserId === user.userId));
  },

  // Check if maintenance can be closed
  canClose: (maintenance, user) => {
    return maintenance.status === MAINTENANCE_CONSTANTS.STATUS.COMPLETED &&
           (user.role === 'Admin' || user.role === 'DepartmentHead');
  },

  // Check if maintenance can be approved
  canApprove: (maintenance, user) => {
    return maintenance.status === MAINTENANCE_CONSTANTS.STATUS.PENDING &&
           (user.role === 'Admin' || user.role === 'DepartmentHead');
  },

  // Check if maintenance can be cancelled
  canCancel: (maintenance, user) => {
    const allowedStatuses = [
      MAINTENANCE_CONSTANTS.STATUS.PENDING,
      MAINTENANCE_CONSTANTS.STATUS.APPROVED,
      MAINTENANCE_CONSTANTS.STATUS.SCHEDULED
    ];
    return allowedStatuses.includes(maintenance.status) &&
           (user.role === 'Admin' || user.role === 'DepartmentHead');
  },

  // Check if maintenance can be revised
  canRevise: (maintenance, user) => {
    const allowedStatuses = [
      MAINTENANCE_CONSTANTS.STATUS.APPROVED,
      MAINTENANCE_CONSTANTS.STATUS.SCHEDULED,
      MAINTENANCE_CONSTANTS.STATUS.IN_PROGRESS
    ];
    return allowedStatuses.includes(maintenance.status) &&
           (user.role === 'Admin' || user.role === 'DepartmentHead');
  },

  // Get progress percentage for progress bars
  getProgressPercentage: (maintenance) => {
    switch (maintenance.status) {
      case MAINTENANCE_CONSTANTS.STATUS.CLOSED: return 100;
      case MAINTENANCE_CONSTANTS.STATUS.COMPLETED: return 80;
      case MAINTENANCE_CONSTANTS.STATUS.IN_PROGRESS: return 60;
      case MAINTENANCE_CONSTANTS.STATUS.SCHEDULED: return 40;
      case MAINTENANCE_CONSTANTS.STATUS.APPROVED: return 20;
      case MAINTENANCE_CONSTANTS.STATUS.PENDING: return 10;
      default: return 0;
    }
  },

  // Check if maintenance is overdue
  isOverdue: (maintenance) => {
    return maintenance.isOverdue || maintenance.status === MAINTENANCE_CONSTANTS.STATUS.OVERDUE;
  },

  // Check if maintenance is awaiting closure
  isAwaitingClosure: (maintenance) => {
    return maintenance.status === MAINTENANCE_CONSTANTS.STATUS.COMPLETED;
  },

  // Check if maintenance process is closed
  isProcessClosed: (maintenance) => {
    return maintenance.status === MAINTENANCE_CONSTANTS.STATUS.CLOSED;
  }
};

// Export maintenance options for dropdowns
export const MAINTENANCE_OPTIONS = {
  STATUS: [
    { value: 'All', label: 'All Statuses' },
    { value: MAINTENANCE_CONSTANTS.STATUS.PENDING, label: 'Pending' },
    { value: MAINTENANCE_CONSTANTS.STATUS.APPROVED, label: 'Approved' },
    { value: MAINTENANCE_CONSTANTS.STATUS.SCHEDULED, label: 'Scheduled' },
    { value: MAINTENANCE_CONSTANTS.STATUS.IN_PROGRESS, label: 'In Progress' },
    { value: MAINTENANCE_CONSTANTS.STATUS.COMPLETED, label: 'Completed (Awaiting Closure)' },
    { value: MAINTENANCE_CONSTANTS.STATUS.CLOSED, label: 'Process Closed' },
    { value: MAINTENANCE_CONSTANTS.STATUS.CANCELLED, label: 'Cancelled' },
    { value: MAINTENANCE_CONSTANTS.STATUS.OVERDUE, label: 'Overdue' }
  ],
  TYPE: [
    { value: 'All', label: 'All Types' },
    { value: MAINTENANCE_CONSTANTS.TYPE.PREVENTIVE, label: 'Preventive Maintenance' },
    { value: MAINTENANCE_CONSTANTS.TYPE.CORRECTIVE, label: 'Corrective Repair' },
    { value: MAINTENANCE_CONSTANTS.TYPE.PREDICTIVE, label: 'Predictive Maintenance' },
    { value: MAINTENANCE_CONSTANTS.TYPE.EMERGENCY, label: 'Emergency Repair' }
  ],
  PRIORITY: [
    { value: 'All', label: 'All Priorities' },
    { value: MAINTENANCE_CONSTANTS.PRIORITY.LOW, label: 'Low Priority' },
    { value: MAINTENANCE_CONSTANTS.PRIORITY.MEDIUM, label: 'Medium Priority' },
    { value: MAINTENANCE_CONSTANTS.PRIORITY.HIGH, label: 'High Priority' },
    { value: MAINTENANCE_CONSTANTS.PRIORITY.CRITICAL, label: 'Critical Priority' }
  ]
};

// Enum mappings for backend communication
export const MAINTENANCE_ENUM_MAPS = {
  TYPE_TO_BACKEND: {
    'Preventive': 1,
    'Corrective': 2,
    'Predictive': 3,
    'Emergency': 4
  },
  PRIORITY_TO_BACKEND: {
    'Low': 1,
    'Medium': 2,
    'High': 3,
    'Critical': 4
  },
  BACKEND_TO_TYPE: {
    1: 'Preventive',
    2: 'Corrective',
    3: 'Predictive',
    4: 'Emergency'
  },
  BACKEND_TO_PRIORITY: {
    1: 'Low',
    2: 'Medium',
    3: 'High',
    4: 'Critical'
  }
};

// Helper functions for form data preparation
export const maintenanceFormHelpers = {
  // Prepare maintenance creation data for backend
  prepareCreateData: (formData) => {
    return {
      ...formData,
      type: MAINTENANCE_ENUM_MAPS.TYPE_TO_BACKEND[formData.type] || 1,
      priority: MAINTENANCE_ENUM_MAPS.PRIORITY_TO_BACKEND[formData.priority] || 2,
      estimatedDurationDays: parseInt(formData.estimatedDurationDays) || 1,
      estimatedCost: parseFloat(formData.estimatedCost) || 0
    };
  },

  // Prepare maintenance completion data for backend
  prepareCompleteData: (formData) => {
    return {
      ...formData,
      actualCost: parseFloat(formData.actualCost) || 0,
      actualCompletionDate: formData.actualCompletionDate || new Date().toISOString()
    };
  },

  // Prepare maintenance revision data for backend
  prepareReviseData: (formData) => {
    return {
      ...formData,
      revisedDurationDays: parseInt(formData.revisedDurationDays) || 1,
      revisedEstimatedCost: formData.revisedEstimatedCost ? parseFloat(formData.revisedEstimatedCost) : null
    };
  },

  // Format maintenance data from backend for display
  formatMaintenanceData: (maintenance) => {
    if (!maintenance) return null;
    
    return {
      ...maintenance,
      type: MAINTENANCE_ENUM_MAPS.BACKEND_TO_TYPE[maintenance.type] || maintenance.type,
      priority: MAINTENANCE_ENUM_MAPS.BACKEND_TO_PRIORITY[maintenance.priority] || maintenance.priority,
      processStatus: maintenanceHelpers.getStatusDisplayName(maintenance.status),
      progressPercentage: maintenanceHelpers.getProgressPercentage(maintenance),
      canClose: maintenanceHelpers.canClose(maintenance, { role: 'Admin' }), // Default check
      isProcessClosed: maintenanceHelpers.isProcessClosed(maintenance),
      isAwaitingClosure: maintenanceHelpers.isAwaitingClosure(maintenance)
    };
  }
};

// Default form data templates
export const MAINTENANCE_FORM_TEMPLATES = {
  CREATE: {
    assetId: '',
    scheduledDate: new Date().toISOString().split('T')[0],
    estimatedDurationDays: 1,
    estimatedCost: '',
    description: '',
    type: 'Preventive',
    priority: 'Medium'
  },
  COMPLETE: {
    actualCost: '',
    actionsPerformed: '',
    actualCompletionDate: new Date().toISOString().split('T')[0]
  },
  CLOSE: {
    closureNotes: '',
    qualityVerified: false,
    documentationComplete: false
  },
  REVISE: {
    revisedDurationDays: 1,
    revisedEstimatedCost: '',
    revisionReason: '',
    newScheduledDate: ''
  }
};
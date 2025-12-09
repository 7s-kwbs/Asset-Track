// src/constants/maintenanceConstants.js
export const MAINTENANCE_TYPES = {
  Preventive: 'Preventive',
  Corrective: 'Corrective', 
  Predictive: 'Predictive',
  Emergency: 'Emergency'
};

export const MAINTENANCE_PRIORITIES = {
  Low: 'Low',
  Medium: 'Medium',
  High: 'High',
  Critical: 'Critical'
};

export const MAINTENANCE_STATUSES = {
  Pending: 'Pending',
  Approved: 'Approved',
  InProgress: 'InProgress',
  Completed: 'Completed',
  Cancelled: 'Cancelled'
};

export const MAINTENANCE_TYPE_OPTIONS = [
  { value: 'Preventive', label: 'Preventive Maintenance' },
  { value: 'Corrective', label: 'Corrective Repair' },
  { value: 'Predictive', label: 'Predictive Maintenance' },
  { value: 'Emergency', label: 'Emergency Repair' }
];

export const MAINTENANCE_PRIORITY_OPTIONS = [
  { value: 'Low', label: 'Low Priority' },
  { value: 'Medium', label: 'Medium Priority' },
  { value: 'High', label: 'High Priority' },
  { value: 'Critical', label: 'Critical Priority' }
];

export const MAINTENANCE_STATUS_OPTIONS = [
  { value: 'All', label: 'All Statuses' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Approved', label: 'Approved' },
  { value: 'InProgress', label: 'In Progress' },
  { value: 'Completed', label: 'Completed' },
  { value: 'Cancelled', label: 'Cancelled' }
];
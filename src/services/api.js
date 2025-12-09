// src/services/api.js
import axios from "axios";

const api = axios.create({
  baseURL: "https://localhost:7027/api",
});

// Request interceptor for adding auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// SINGLE Response interceptor for handling all errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Server responded with error status
      const status = error.response.status;
      const data = error.response.data;
      
      // Create user-friendly error messages
      let userMessage = "An error occurred";
      
      switch (status) {
        case 400:
          userMessage = data.message || "Invalid request. Please check your input.";
          break;
        case 401:
          userMessage = "Authentication failed. Please login again.";
          // Handle unauthorized access (e.g., redirect to login)
          localStorage.removeItem("token");
          window.location.href = '/login';
          break;
        case 403:
          userMessage = "Access denied. You don't have permission.";
          break;
        case 404:
          userMessage = "Resource not found.";
          break;
        case 500:
          userMessage = "Server error. Please try again later.";
          break;
        default:
          userMessage = data.message || `Error ${status}: ${data.title || 'Unknown error'}`;
      }
      
      // Enhance the error with user-friendly message
      error.userMessage = userMessage;
      
      // Log the error for debugging
      console.error('API Error Response:', {
        status: error.response.status,
        data: error.response.data,
        headers: error.response.headers,
        userMessage: userMessage
      });
    } else if (error.request) {
      // Request was made but no response received
      console.error('API No Response:', error.request);
      error.userMessage = "Network error. Please check your connection.";
    } else {
      // Something else happened
      console.error('API Setup Error:', error.message);
      error.userMessage = "Application error. Please try again.";
    }
    
    return Promise.reject(error);
  }
);

// Auth endpoints
export const authApi = {
  login: (credentials) => api.post("/Auth/login", credentials),
  createUser: (userData) => api.post("/Auth/create-user", userData),
  changePassword: (passwordData) => api.post("/Auth/change-password", passwordData),
};

// User management endpoints
export const userApi = {
  getAllUsers: () => api.get("/Auth/users"),
  createUser: (userData) => api.post("/Auth/create-user", userData),
  getUserById: (userId) => api.get(`/Auth/users/${userId}`),
  updateUser: (userId, userData) => api.put(`/Auth/users/${userId}`, userData),
  toggleUserStatus: (userId, isActive) => {
    return api({
      method: 'patch',
      url: `/Auth/users/${userId}/status`,
      data: JSON.stringify(isActive),
      headers: {
        'Content-Type': 'application/json; charset=utf-8'
      }
    });
  },
  resetUserPassword: (userId) => api.post(`/Auth/users/${userId}/reset-password`),
  deleteUser: (userId) => api.delete(`/Auth/users/${userId}`),
  
  // NEW: Department-specific user endpoints
  getUsersByDepartment: (departmentId) => api.get(`/Auth/department/${departmentId}/users`),
  getMyDepartmentUsers: () => api.get("/Auth/my-department/users")
};

// Department endpoints
export const departmentApi = {
  getAllDepartments: () => api.get("/Department"),
  getDepartmentById: (id) => api.get(`/Department/${id}`),
  createDepartment: (departmentData) => api.post("/Department", departmentData),
  updateDepartment: (id, departmentData) => api.put(`/Department/${id}`, departmentData),
  deleteDepartment: (id) => api.delete(`/Department/${id}`),
};

// Category endpoints
export const categoryApi = {
  getAllCategories: () => api.get("/AssetCategory"),
  getCategoryById: (id) => api.get(`/AssetCategory/${id}`),
  generateAssetCode: (id) => api.get(`/AssetCategory/${id}/generate-code`),
  reserveAssetCode: (id) => api.get(`/AssetCategory/${id}/reserve-code`),
  createCategory: (data) => api.post("/AssetCategory", data),
  updateCategory: (id, data) => api.put(`/AssetCategory/${id}`, data),
  deleteCategory: (id) => api.delete(`/AssetCategory/${id}`),
  
  // ADD this new endpoint
  getDepreciationCategories: () => api.get("/AssetCategory/depreciation-categories")
};

// Location endpoints
export const locationApi = {
  getAllLocations: () => api.get("/Location"),
  getLocationById: (id) => api.get(`/Location/${id}`),
  createLocation: (locationData) => api.post("/Location", locationData),
  updateLocation: (id, locationData) => api.put(`/Location/${id}`, locationData),
  deleteLocation: (id) => api.delete(`/Location/${id}`),
};

// Vendor endpoints
export const vendorApi = {
  getAllVendors: () => api.get("/Vendor"),
  getVendorById: (id) => api.get(`/Vendor/${id}`),
  createVendor: (vendorData) => api.post("/Vendor", vendorData),
  updateVendor: (id, vendorData) => api.put(`/Vendor/${id}`, vendorData),
  deleteVendor: (id) => api.delete(`/Vendor/${id}`),
  approveVendor: (id, statusData) => api.put(`/Vendor/${id}/approve`, statusData),
};

// Asset endpoints
export const assetApi = {
  // Basic asset operations
  getAssets: () => api.get("/Asset"),
  getAssetById: (id) => api.get(`/Asset/${id}`),
  createAsset: (assetData) => api.post("/Asset", assetData),
  updateAsset: (id, assetData) => api.put(`/Asset/${id}`, assetData),
  approveAsset: (assetId, action) => api.post(`/Asset/${assetId}/approve`, { action }),
  
  // Bulk operations
  createAssetsBulk: (bulkData) => api.post("/Asset/bulk", bulkData),
  
  // Specialized asset endpoints
  getDisposedAssets: () => api.get("/Asset/disposed"),
  getMyAssets: () => api.get("/Asset/my-assets"),
  generateAssetCode: (categoryId) => api.get(`/Asset/categories/${categoryId}/generate-code`),
  
  // NEW: Department-specific asset endpoints
  getDepartmentAssets: () => api.get("/Asset/department"),
  getAssetsByDepartment: (departmentId) => api.get(`/Asset/department/${departmentId}`)
};

// Assignment endpoints
export const assignmentApi = {
  // Basic assignment operations
  getAssignments: () => api.get("/AssetAssignment"),
  getAssignmentById: (assignmentId) => api.get(`/AssetAssignment/${assignmentId}`),
  assignAsset: (assignmentData) => api.post("/AssetAssignment/assign", assignmentData),
  unassignAsset: (assignmentId) => api.delete(`/AssetAssignment/unassign/${assignmentId}`),
  
  // NEW: Department-specific assignment endpoints
  getDepartmentAssignments: () => api.get("/AssetAssignment/department")
};

// Maintenance endpoints
export const maintenanceApi = {
  // Maintenance schedules
  getAllMaintenanceSchedules: () => api.get("/Maintenance"),
  getMaintenanceById: (id) => api.get(`/Maintenance/${id}`),
  createMaintenanceSchedule: (maintenanceData) => api.post("/Maintenance", maintenanceData),
  updateMaintenanceSchedule: (id, maintenanceData) => api.put(`/Maintenance/${id}`, maintenanceData),
  deleteMaintenanceSchedule: (id) => api.delete(`/Maintenance/${id}`),
  
  // Maintenance actions
  approveMaintenance: (scheduleId) => api.post(`/Maintenance/${scheduleId}/approve`),
  startMaintenance: (scheduleId) => api.post(`/Maintenance/${scheduleId}/start`),
  completeMaintenance: (scheduleId, completionData) => api.post(`/Maintenance/${scheduleId}/complete`, completionData),
  closeMaintenanceProcess: (scheduleId, closureData) => api.post(`/Maintenance/${scheduleId}/close`, closureData),
  reviseMaintenance: (scheduleId, revisionData) => api.post(`/Maintenance/${scheduleId}/revise`, revisionData),
  cancelMaintenance: (scheduleId, reason) => api.post(`/Maintenance/${scheduleId}/cancel`, { reason }),
  
  // Maintenance reports and stats
  getMaintenanceStats: () => api.get("/Maintenance/stats"),
  getMaintenanceDashboard: () => api.get("/Maintenance/dashboard")
};

// Transfer endpoints
export const transferApi = {
  getTransfers: () => api.get("/AssetTransfer"),
  getTransferById: (id) => api.get(`/AssetTransfer/${id}`),
  createTransfer: (transferData) => api.post("/AssetTransfer", transferData),
  updateTransfer: (id, transferData) => api.put(`/AssetTransfer/${id}`, transferData),
  approveTransfer: (transferId) => api.post(`/AssetTransfer/${transferId}/approve`),
  rejectTransfer: (transferId, reason) => api.post(`/AssetTransfer/${transferId}/reject`, { reason }),
  completeTransfer: (transferId) => api.post(`/AssetTransfer/${transferId}/complete`)
};

// Notification endpoints
export const notificationApi = {
  // Get all notifications for the current user
  getNotifications: () => api.get("/Notifications"),
  
  // Mark a specific notification as read
  markAsRead: (id) => api.put(`/Notifications/${id}/read`),
  
  // Mark all notifications as read
  markAllAsRead: () => api.put("/Notifications/mark-all-read"),
  
  // Delete a notification
  deleteNotification: (id) => api.delete(`/Notifications/${id}`),
  
  // Clear all notifications for user
  clearAll: () => api.delete("/Notifications/clear-all"),
};

// Report endpoints
export const reportApi = {
  getInventoryReport: (params) => api.get(`/reports/assets/inventory?${params}`),
  getAssignmentReport: (params) => api.get(`/reports/assets/assignments?${params}`),
  getDisposalReport: (params) => api.get(`/reports/assets/disposals?${params}`),
  getGraphicalSummary: () => api.get('/reports/assets/dashboard'),
  
  exportInventoryReport: (params) => api.get(`/reports/assets/export/inventory?${params}`, {
    responseType: 'blob'
  }),
  exportAssignmentReport: (params) => api.get(`/reports/assets/export/assignments?${params}`, {
    responseType: 'blob'
  }),
  exportDisposalReport: (params) => api.get(`/reports/assets/export/disposals?${params}`, {
    responseType: 'blob'
  })
};

// Depreciation endpoints
export const depreciationApi = {
  getDepreciations: () => api.get("/Depreciation"),
  getDepreciationByAssetId: (assetId) => api.get(`/Depreciation/asset/${assetId}`),
  applyDepreciation: (depreciationData) => api.post("/Depreciation", depreciationData),
  getDepreciationReport: (params) => api.get(`/Depreciation/report?${params}`)
};

// Dashboard endpoints
export const dashboardApi = {
  getAdminDashboard: () => api.get("/Dashboard/admin"),
  getDepartmentHeadDashboard: () => api.get("/Dashboard/department-head"),
  getUserDashboard: () => api.get("/Dashboard/user")
};

// Export the base api instance if needed elsewhere
export default api;
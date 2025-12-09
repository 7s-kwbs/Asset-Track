// src/services/assetService.js
import api from './api';
import { assetApi } from './api'; // Add this import

// Asset endpoints
export const assetService = {
  // Get all assets
  getAssets: () => {
    return api.get('/Asset');
  },

  // Get asset by ID
  getAssetById: (id) => {
    return api.get(`/Asset/${id}`);
  },

  // Create new asset
  createAsset: (assetData) => {
    return api.post('/Asset', assetData);
  },

  // Update asset
  updateAsset: (id, assetData) => {
    return api.put(`/Asset/${id}`, assetData);
  },

  // Approve asset
  approveAsset: (assetId, action) => {
    // assetId should be a valid GUID string
    return api.post(`/Asset/${assetId}/approve?action=${action}`);
  },

  //Create Bulk Assets
  createAssetsBulk: (bulkData) => {
    return api.post('/Asset/bulk', bulkData);
  },

  //My assets
  getMyAssets: () => {
    return api.get('/Asset/my-assets');
  },
  
  // Get assets for current department (for department heads)
  getDepartmentAssets: () => {
    return assetApi.getDepartmentAssets(); // FIXED: Use assetApi instead of api
  },

  // Get assets by specific department (for admins)
  getAssetsByDepartment: (departmentId) => {
    return assetApi.getAssetsByDepartment(departmentId); // FIXED: Use assetApi
  },

  // Get disposed assets
  getDisposedAssets: () => {
    return api.get('/Asset/disposed');
  },

  // Remove the duplicate getDepartmentAssets function
  // getDepartmentAssets: () => assetApi.getDepartmentAssets(), // DELETE THIS LINE

  // Asset Disposal endpoints
  requestDisposal: (disposalData) => {
    return api.post('/AssetDisposal/request', disposalData);
  },

  approveDisposal: (disposalId) => {
    return api.put(`/AssetDisposal/${disposalId}/approve`);
  },

  rejectDisposal: (disposalId, rejectionReason) => {
    return api.put(`/AssetDisposal/${disposalId}/reject`, { rejectionReason });
  },

  getDisposals: () => {
    return api.get('/AssetDisposal');
  },

  getDisposalById: (disposalId) => {
    return api.get(`/AssetDisposal/${disposalId}`);
  },

  // Asset QR Code endpoints
  generateQRCode: (assetId) => {
    return api.post(`/AssetQRCode/generate/${assetId}`);
  },

  getQRCode: (assetId) => {
    return api.get(`/AssetQRCode/${assetId}`);
  },

  downloadQRCode: (assetId) => {
    return api.get(`/AssetQRCode/download-qr/${assetId}`, {
      responseType: 'blob'
    });
  },

  // Asset Transfer endpoints
  requestTransfer: (transferData) => {
    return api.post('/AssetTransfer/request', transferData);
  },

  approveTransfer: (transferId) => {
    return api.put(`/AssetTransfer/approve/${transferId}`);
  },

  rejectTransfer: (transferId, rejectionReason) => {
    return api.put(`/AssetTransfer/reject/${transferId}`, { 
      rejectionReason: rejectionReason 
    });
  },

  getTransfers: () => {
    return api.get('/AssetTransfer');
  },

  getTransferById: (id) => {
    return api.get(`/AssetTransfer/${id}`);
  }
};

export const actionLogService = {
  // Get action logs with filters
  getActionLogs: (filters = {}) => {
    const params = new URLSearchParams();
    
    if (filters.fromDate) params.append('fromDate', filters.fromDate);
    if (filters.toDate) params.append('toDate', filters.toDate);
    if (filters.entityType) params.append('entityType', filters.entityType);
    if (filters.actionType) params.append('actionType', filters.actionType);
    
    const queryString = params.toString();
    const url = queryString ? `/ActionLog?${queryString}` : '/ActionLog';
    
    return api.get(url);
  },

  // Get log by ID
  getActionLogById: (id) => {
    return api.get(`/ActionLog/${id}`);
  }
};

export default assetService;
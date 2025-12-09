// src/services/depreciationService.js
import api from './api';

export const depreciationService = {
  // Get all depreciation records
  getDepreciations: () => api.get('/Depreciation').then(response => {
    // Handle different response structures
    if (response.data && Array.isArray(response.data)) {
      return { data: response.data };
    } else if (response.data && response.data.data && Array.isArray(response.data.data)) {
      return { data: response.data.data };
    } else if (response.data && response.data.success && Array.isArray(response.data.data)) {
      return { data: response.data.data };
    }
    return { data: [] };
  }),

  // Get depreciation record by ID
  getDepreciationById: (id) => api.get(`/Depreciation/${id}`),

  // Get depreciations by asset ID
  getDepreciationsByAssetId: (assetId) => api.get(`/Depreciation/asset/${assetId}`).then(response => {
    // Handle different response structures
    if (response.data && Array.isArray(response.data)) {
      return { data: response.data };
    } else if (response.data && response.data.data && Array.isArray(response.data.data)) {
      return { data: response.data.data };
    } else if (response.data && response.data.success && Array.isArray(response.data.data)) {
      return { data: response.data.data };
    }
    return { data: [] };
  }),

  // Get depreciation schedule for an asset
  getDepreciationSchedule: (assetId) => api.get(`/Depreciation/asset/${assetId}/schedule`),

  // Get depreciations by fiscal year
  getDepreciationsByFiscalYear: (fiscalYear) => api.get(`/Depreciation/fiscal-year/${fiscalYear}`).then(response => {
    // Handle different response structures
    if (response.data && Array.isArray(response.data)) {
      return { data: response.data };
    } else if (response.data && response.data.data && Array.isArray(response.data.data)) {
      return { data: response.data.data };
    } else if (response.data && response.data.success && Array.isArray(response.data.data)) {
      return { data: response.data.data };
    }
    return { data: [] };
  }),

  // Remove depreciation (only write operation available)
  removeDepreciation: (id) => api.delete(`/Depreciation/${id}`)

  // REMOVED: applyDepreciation method since it's now automatic
};
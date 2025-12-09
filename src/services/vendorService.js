// src/services/vendorService.js
import { vendorApi } from './api';

export const vendorService = {
  // Get all vendors
  getVendors: () => vendorApi.getAllVendors(),
  
  // Get vendor by ID
  getVendor: (id) => vendorApi.getVendorById(id),
  
  // Create new vendor
  createVendor: (vendorData) => vendorApi.createVendor(vendorData),
  
  // Update vendor
  updateVendor: (id, vendorData) => vendorApi.updateVendor(id, vendorData),
  
  // Delete vendor
  deleteVendor: (id) => vendorApi.deleteVendor(id),
  
  // Approve/Reject vendor
  approveVendor: (id, status) => vendorApi.approveVendor(id, { status })
};
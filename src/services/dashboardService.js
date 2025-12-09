// src/services/dashboardService.js
import { assetService } from './assetService';
import { maintenanceService } from './maintenanceService';
import { notificationApi } from './api';
import { vendorService } from './vendorService';
import { userService } from './userService';

// Helper function to extract data from API responses
const extractData = (response) => {
  if (!response) return [];
  if (Array.isArray(response.data)) return response.data;
  if (response.data && Array.isArray(response.data.data)) return response.data.data;
  if (response.data && Array.isArray(response.data.items)) return response.data.items;
  if (response.data && response.data.success && Array.isArray(response.data.data)) return response.data.data;
  return response.data || [];
};

export const dashboardService = {
  // Get dashboard statistics by aggregating from various services
  getDashboardStats: async () => {
    try {
      const [
        assetsResponse,
        maintenanceResponse,
        disposalsResponse,
        vendorsResponse,
        usersResponse
      ] = await Promise.all([
        assetService.getAssets(),
        maintenanceService.getAllMaintenanceSchedules(),
        assetService.getDisposals(),
        vendorService.getVendors(),
        userService.getUsers()
      ]);

      // Extract data from responses
      const assets = extractData(assetsResponse);
      const maintenance = extractData(maintenanceResponse);
      const disposals = extractData(disposalsResponse);
      const vendors = extractData(vendorsResponse);
      const users = extractData(usersResponse);

      // Count pending maintenance
      const pendingMaintenance = maintenance.filter(
        m => m.status === 'Pending' || m.status === 'Requested'
      ).length || 0;

      // Count pending disposals
      const pendingDisposals = disposals.filter(
        d => d.status === 'Pending'
      ).length || 0;

      // Count pending vendors
      const pendingVendors = vendors.filter(
        v => v.status === 'Pending'
      ).length || 0;

      // Count active users
      const activeUsers = users.filter(u => u.isActive).length || 0;

      return {
        totalAssets: assets.length,
        activeUsers,
        pendingMaintenance,
        pendingApprovals: pendingMaintenance + pendingDisposals + pendingVendors
      };
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      throw error;
    }
  },

  // Get recent notifications
  getRecentNotifications: () => notificationApi.getNotifications(),

  // Get pending approvals from various services
  getPendingApprovals: async () => {
    try {
      const [
        maintenanceResponse,
        disposalsResponse,
        vendorsResponse,
        transfersResponse
      ] = await Promise.all([
        maintenanceService.getAllMaintenanceSchedules(),
        assetService.getDisposals(),
        vendorService.getVendors(),
        assetService.getTransfers()
      ]);

      // Extract data from responses
      const maintenance = extractData(maintenanceResponse);
      const disposals = extractData(disposalsResponse);
      const vendors = extractData(vendorsResponse);
      const transfers = extractData(transfersResponse);

      const approvals = [];

      // Add maintenance approvals
      maintenance.filter(m => m.status === 'Pending').forEach(m => {
        approvals.push({
          id: m.scheduleId || m.id,
          type: 'Maintenance',
          title: `Maintenance for ${m.assetName || 'Asset'}`,
          requestedBy: m.requestedBy || 'Unknown',
          createdDate: m.requestedDate || m.createdDate,
          status: m.status
        });
      });

      // Add disposal approvals
      disposals.filter(d => d.status === 'Pending').forEach(d => {
        approvals.push({
          id: d.disposalId || d.id,
          type: 'Disposal',
          title: `Disposal of ${d.assetName || 'Asset'}`,
          requestedBy: d.requestedBy || 'Unknown',
          createdDate: d.requestedDate || d.createdDate,
          status: d.status
        });
      });

      // Add vendor approvals
      vendors.filter(v => v.status === 'Pending').forEach(v => {
        approvals.push({
          id: v.vendorId || v.id,
          type: 'Vendor',
          title: `Vendor: ${v.vendorName || 'New Vendor'}`,
          requestedBy: v.requestedBy || 'Unknown',
          createdDate: v.createdDate,
          status: v.status
        });
      });

      // Add transfer approvals
      transfers.filter(t => t.status === 'Pending').forEach(t => {
        approvals.push({
          id: t.transferId || t.id,
          type: 'Transfer',
          title: `Transfer of ${t.assetName || 'Asset'}`,
          requestedBy: t.requestedBy || 'Unknown',
          createdDate: t.requestedDate || t.createdDate,
          status: t.status
        });
      });

      return approvals.sort((a, b) => new Date(b.createdDate) - new Date(a.createdDate));
    } catch (error) {
      console.error('Error fetching pending approvals:', error);
      throw error;
    }
  }
};
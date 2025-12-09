// src/services/deptHeadService.js
import { assetService } from './assetService';
import { maintenanceService } from './maintenanceService';
import { userService } from './userService'; // Add this import
import { assignmentService } from './assignmentService'; // Add this import

// Helper function to extract data from API responses
const extractData = (response) => {
  if (!response) return [];
  
  // Handle different response structures
  if (Array.isArray(response.data)) return response.data;
  if (response.data && Array.isArray(response.data.data)) return response.data.data;
  if (response.data && Array.isArray(response.data.items)) return response.data.data;
  if (response.data && response.data.success && Array.isArray(response.data.data)) return response.data.data;
  
  // If it's a single object, return it in an array or as-is depending on context
  return response.data || [];
};

export const deptHeadService = {
  // Get dashboard statistics for department head - UPDATED
  getDashboardStats: async (departmentId) => {
    try {
      console.log('🔄 DeptHeadService - Fetching stats for department:', departmentId);
      
      // Use the new department-specific endpoints
      const [assetsResponse, maintenanceResponse, usersResponse, assignmentsResponse] = await Promise.all([
        assetService.getDepartmentAssets(), // Use department-specific endpoint
        maintenanceService.getAllMaintenanceSchedules(),
        userService.getMyDepartmentUsers(), // Use department-specific endpoint
        assignmentService.getDepartmentAssignments() // Use department-specific endpoint
      ]);

      console.log('📊 DeptHeadService - Raw responses:', {
        assets: assetsResponse,
        maintenance: maintenanceResponse,
        users: usersResponse,
        assignments: assignmentsResponse
      });

      // Extract data from responses using the helper function
      const assets = extractData(assetsResponse);
      const maintenance = extractData(maintenanceResponse);
      const users = extractData(usersResponse);
      const assignments = extractData(assignmentsResponse);

      console.log('📊 DeptHeadService - Extracted data:', {
        assetsCount: assets.length,
        maintenanceCount: maintenance.length,
        usersCount: users.length,
        assignmentsCount: assignments.length
      });

      // Get department asset IDs for filtering maintenance
      const departmentAssetIds = assets.map(asset => {
        return asset.assetId || asset.id || asset.AssetId || asset.assetID;
      });

      console.log('📊 DeptHeadService - Department asset IDs:', departmentAssetIds);

      // Count pending maintenance for department assets
      const pendingMaintenance = maintenance.filter(m => {
        const assetId = m.assetId || m.assetID || m.AssetId;
        return departmentAssetIds.includes(assetId) && 
               (m.status === 'Pending' || m.status === 'Requested' || m.status === 'Scheduled');
      }).length || 0;

      // Count active users in department (excluding department heads and admins)
      const activeUsers = users.filter(user => 
        user.isActive !== false && 
        user.roleName !== 'Admin' && 
        user.roleName !== 'DepartmentHead'
      ).length;

      // Calculate total value of department assets
      const totalValue = assets.reduce((sum, asset) => {
        const value = asset.currentValue || asset.purchaseCost || asset.value || 0;
        return sum + (typeof value === 'string' ? parseFloat(value) || 0 : value);
      }, 0);

      // Count assets under maintenance
      const underMaintenance = assets.filter(asset => {
        const status = asset.status?.toLowerCase() || '';
        return status.includes('maintenance') || status.includes('under_maintenance') || status.includes('repair');
      }).length;

      // Count pending approvals (maintenance requests)
      const pendingApprovals = maintenance.filter(m => {
        const assetId = m.assetId || m.assetID || m.AssetId;
        return departmentAssetIds.includes(assetId) && m.status === 'Pending';
      }).length;

      const stats = {
        totalAssets: assets.length,
        totalValue: totalValue,
        activeUsers: activeUsers,
        pendingMaintenance: pendingMaintenance,
        pendingRequests: pendingMaintenance, // You can differentiate this if needed
        underMaintenance: underMaintenance,
        pendingApprovalsCount: pendingApprovals
      };

      console.log('📊 DeptHeadService - Final stats:', stats);
      return stats;

    } catch (error) {
      console.error('❌ Error fetching department stats:', error);
      // Return default values instead of throwing error
      return {
        totalAssets: 0,
        totalValue: 0,
        activeUsers: 0,
        pendingMaintenance: 0,
        pendingRequests: 0,
        underMaintenance: 0,
        pendingApprovalsCount: 0
      };
    }
  },

  // Get recent notifications for department
  getRecentNotifications: () => notificationApi.getNotifications(),

  // Get pending approvals for department - UPDATED
  getPendingApprovals: async (departmentId) => {
    try {
      console.log('🔄 DeptHeadService - Fetching approvals for department:', departmentId);
      
      const [maintenanceResponse, assetsResponse] = await Promise.all([
        maintenanceService.getAllMaintenanceSchedules(),
        assetService.getDepartmentAssets() // Use department-specific endpoint
      ]);

      const maintenance = extractData(maintenanceResponse);
      const assets = extractData(assetsResponse);
      
      console.log('📋 DeptHeadService - Data for approvals:', {
        maintenanceCount: maintenance.length,
        assetsCount: assets.length
      });

      // Get department asset IDs
      const departmentAssetIds = assets.map(asset => {
        return asset.assetId || asset.id || asset.AssetId || asset.assetID;
      });

      const approvals = [];

      // Add maintenance approvals for department assets
      maintenance.filter(m => {
        const assetId = m.assetId || m.assetID || m.AssetId;
        return departmentAssetIds.includes(assetId) && 
               (m.status === 'Pending' || m.status === 'Requested');
      }).forEach(m => {
        const assetId = m.assetId || m.assetID || m.AssetId;
        const asset = assets.find(a => {
          const aId = a.assetId || a.id || a.AssetId || a.assetID;
          return aId == assetId;
        });
        
        approvals.push({
          id: m.scheduleId || m.id || m.maintenanceId,
          type: 'Maintenance',
          title: `Maintenance for ${asset?.assetName || asset?.name || 'Asset'}`,
          requestedBy: m.requestedBy || 'Unknown',
          createdDate: m.requestedDate || m.createdDate || m.dateCreated,
          status: m.status,
          priority: m.priority || 'medium',
          assetName: asset?.assetName || 'Unknown Asset'
        });
      });

      // Add asset registration approvals (if any pending assets in department)
      const pendingAssets = assets.filter(asset => 
        asset.status === 'Pending' || asset.status === 'PendingApproval'
      );
      
      pendingAssets.forEach(asset => {
        approvals.push({
          id: asset.assetId || asset.id,
          type: 'Asset Registration',
          title: `New Asset: ${asset.assetName || 'Unnamed Asset'}`,
          requestedBy: asset.requestedBy || 'Unknown',
          createdDate: asset.requestedDate || asset.createdDate || new Date(),
          status: asset.status,
          priority: 'medium',
          assetName: asset.assetName || 'Unknown Asset'
        });
      });

      const sortedApprovals = approvals.sort((a, b) => new Date(b.createdDate) - new Date(a.createdDate));
      console.log('📋 DeptHeadService - Final approvals:', sortedApprovals);
      
      return sortedApprovals;
    } catch (error) {
      console.error('❌ Error fetching pending approvals:', error);
      return [];
    }
  },

  // NEW: Get department users
  getDepartmentUsers: async (departmentId) => {
    try {
      const response = await userService.getMyDepartmentUsers();
      const users = extractData(response);
      
      // Filter out department heads and admins, only return staff
      const staffUsers = users.filter(user => 
        user.roleName !== 'Admin' && 
        user.roleName !== 'DepartmentHead' &&
        user.isActive !== false
      );
      
      return staffUsers;
    } catch (error) {
      console.error('Error fetching department users:', error);
      return [];
    }
  },

  // NEW: Get department assignments
  getDepartmentAssignments: async () => {
    try {
      const response = await assignmentService.getDepartmentAssignments();
      return extractData(response);
    } catch (error) {
      console.error('Error fetching department assignments:', error);
      return [];
    }
  }
};
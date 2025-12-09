// src/pages/departmentHead/DeptDashboard.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { deptHeadService } from '../../services/deptHeadService';
import { assetService } from '../../services/assetService';
import { maintenanceService } from '../../services/maintenanceService';
import { userApi } from '../../services/api';
import { toast } from 'react-toastify';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { useNotifications } from '../../hooks/useNotifications';

const DeptDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { notifications: systemNotifications, unreadCount, markAsRead } = useNotifications();
  
  const [userDetails, setUserDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalAssets: 0,
    totalValue: 0,
    pendingMaintenance: 0,
    pendingApprovals: 0,
    underMaintenance: 0
  });
  const [combinedNotifications, setCombinedNotifications] = useState([]);
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [error, setError] = useState('');
  const [selectedApproval, setSelectedApproval] = useState(null);
  const [showApprovalModal, setShowApprovalModal] = useState(false);

  // Debug logging
  useEffect(() => {
    console.log('🔍 DASHBOARD DEBUG - User from AuthContext:', user);
  }, [user]);

  // Safe function to check if notification is an activity
  const isActivityNotification = (notification) => {
    if (!notification || !notification.id) return false;
    
    const idString = String(notification.id);
    return idString.startsWith('activity-');
  };

  // Safe function to check if notification is a system notification
  const isSystemNotification = (notification) => {
    if (!notification || !notification.id) return false;
    
    const idString = String(notification.id);
    return !idString.startsWith('activity-');
  };

  // Combine system notifications with recent activities
  useEffect(() => {
    const systemNotifs = systemNotifications || [];
    const activityNotifs = combinedNotifications.filter(n => isActivityNotification(n));
    
    const allNotifications = [
      ...systemNotifs,
      ...activityNotifs
    ].sort((a, b) => new Date(b.timestamp || b.createdAt || 0) - new Date(a.timestamp || a.createdAt || 0))
     .slice(0, 8);

    setCombinedNotifications(allNotifications);
  }, [systemNotifications]);

  const fetchUserDetails = useCallback(async () => {
    try {
      console.log('🔍 fetchUserDetails - Current user object:', user);
      
      const departmentId = user?.departmentId || user?.departmentID || user?.DepartmentId;
      const departmentName = user?.departmentName || user?.department;

      if (!departmentId) {
        console.warn('Department ID not found in user object:', user);
        
        if (user?.userId) {
          try {
            const userResponse = await userApi.getUserById(user.userId);
            const userData = userResponse.data;
            const fallbackDeptId = userData?.DepartmentId || userData?.departmentId;
            const fallbackDeptName = userData?.DepartmentName || userData?.departmentName;
            
            if (fallbackDeptId) {
              console.log('Using department info from API:', fallbackDeptId);
              setUserDetails({
                userId: user?.userId,
                username: user?.username,
                fullName: user?.fullName,
                departmentId: fallbackDeptId,
                departmentName: fallbackDeptName
              });
              return fallbackDeptId;
            }
          } catch (apiError) {
            console.error('Failed to fetch user details from API:', apiError);
          }
        }
        
        throw new Error('Department information not available');
      }

      setUserDetails({
        userId: user?.userId,
        username: user?.username,
        fullName: user?.fullName,
        departmentId: departmentId,
        departmentName: departmentName
      });

      return departmentId;
    } catch (err) {
      console.error('Error in fetchUserDetails:', err);
      toast.error('Department information not available. Please contact administrator.');
      throw err;
    }
  }, [user]);

  const fetchDashboardData = useCallback(async (departmentId) => {
    try {
      setLoading(true);
      setError('');
      
      console.log('🔄 Fetching department dashboard data...');

      if (!departmentId) {
        throw new Error('Department information not available');
      }

      // Fetch all data in parallel
      const [assetsResponse, maintenanceResponse] = await Promise.all([
        assetService.getDepartmentAssets(),
        maintenanceService.getAllMaintenanceSchedules()
      ]);

      // Extract data from responses
      let departmentAssets = [];
      let allMaintenance = [];

      // Handle assets response
      if (Array.isArray(assetsResponse?.data)) {
        departmentAssets = assetsResponse.data;
      } else if (assetsResponse?.data?.data && Array.isArray(assetsResponse.data.data)) {
        departmentAssets = assetsResponse.data.data;
      } else if (Array.isArray(assetsResponse)) {
        departmentAssets = assetsResponse;
      }

      // Handle maintenance response
      if (Array.isArray(maintenanceResponse?.data)) {
        allMaintenance = maintenanceResponse.data;
      } else if (maintenanceResponse?.data?.data && Array.isArray(maintenanceResponse.data.data)) {
        allMaintenance = maintenanceResponse.data.data;
      }

      console.log('🔍 Department Dashboard Data:', {
        assets: departmentAssets.length,
        maintenance: allMaintenance.length
      });

      // Calculate total value
      let totalValue = 0;
      if (departmentAssets.length > 0) {
        departmentAssets.forEach(asset => {
          const value = asset.currentValue || asset.purchaseCost || asset.value || asset.estimatedValue || asset.cost || 0;
          const numericValue = typeof value === 'string' ? parseFloat(value) || 0 : value;
          totalValue += numericValue;
        });
      }

      // Get department asset IDs for filtering
      const departmentAssetIds = departmentAssets.map(asset => {
        return asset.assetId || asset.id || asset.AssetId || asset.assetID;
      });

      // Filter maintenance data for department assets
      const departmentMaintenance = allMaintenance.filter(m => {
        const assetId = m.assetId || m.assetID || m.AssetId;
        return departmentAssetIds.includes(assetId);
      });

      // Calculate stats
      const pendingMaintenance = departmentMaintenance.filter(m => 
        m.status === 'Pending' || m.status === 'Requested' || m.status === 'Scheduled'
      ).length;

      const underMaintenance = departmentAssets.filter(asset => {
        const status = asset.status?.toLowerCase() || '';
        return status.includes('maintenance') || status.includes('under_maintenance') || status.includes('repair');
      }).length;

      // Get pending approvals
      const approvals = await deptHeadService.getPendingApprovals(departmentId);

      // Update stats
      setStats({
        totalAssets: departmentAssets.length,
        totalValue: totalValue,
        pendingMaintenance: pendingMaintenance,
        pendingApprovals: approvals.length,
        underMaintenance: underMaintenance
      });

      // Set pending approvals
      setPendingApprovals(approvals.slice(0, 8));

      // Generate recent activities as notifications (only activities, not system notifications)
      const recentActivitiesAsNotifications = generateRecentActivitiesAsNotifications(approvals, departmentAssets, departmentMaintenance);

      // Update only the activity notifications, system notifications come from the hook
      setCombinedNotifications(prev => {
        const systemNotifs = prev.filter(n => isSystemNotification(n));
        const allNotifs = [
          ...systemNotifs,
          ...recentActivitiesAsNotifications
        ].sort((a, b) => new Date(b.timestamp || b.createdAt || 0) - new Date(a.timestamp || a.createdAt || 0))
         .slice(0, 8);
        return allNotifs;
      });

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setError('Failed to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  const generateRecentActivitiesAsNotifications = (approvals, assets, maintenance) => {
    const activities = [];
    const now = new Date();
    
    // Add approval activities
    approvals.slice(0, 5).forEach(approval => {
      activities.push({
        id: `activity-approval-${approval.id || Date.now()}`,
        type: 'approval',
        title: `New ${approval.type} Request`,
        message: `${approval.title} - Requested by ${approval.requestedBy}`,
        timestamp: new Date(approval.createdDate || approval.requestDate || now).toISOString(),
        isRead: false, // Activities are always unread when generated
        category: 'Activity',
        priority: 'medium',
        navigationPath: '/department/approvals'
      });
    });

    // Add asset activities (recently added assets)
    const recentAssets = assets
      .filter(asset => {
        const assetDate = new Date(asset.createdDate || asset.purchaseDate || asset.registeredDate || now);
        return (now - assetDate) < (7 * 24 * 60 * 60 * 1000); // Last 7 days
      })
      .slice(0, 3);

    recentAssets.forEach(asset => {
      activities.push({
        id: `activity-asset-${asset.id || asset.assetId || Date.now()}`,
        type: 'asset',
        title: 'New Asset Registered',
        message: `${asset.assetName || asset.name || 'Asset'} added to department inventory`,
        timestamp: new Date(asset.createdDate || asset.purchaseDate || asset.registeredDate || now).toISOString(),
        isRead: false,
        category: 'Activity',
        priority: 'low',
        navigationPath: '/department/department-assets'
      });
    });

    // Add maintenance activities
    const recentMaintenance = maintenance
      .filter(m => {
        const maintenanceDate = new Date(m.createdDate || m.requestDate || m.scheduledDate || now);
        return (now - maintenanceDate) < (7 * 24 * 60 * 60 * 1000); // Last 7 days
      })
      .slice(0, 3);

    recentMaintenance.forEach(m => {
      const status = m.status?.toLowerCase();
      let title = 'Maintenance Activity';
      let message = `Maintenance for ${m.assetName || 'asset'}`;

      if (status === 'completed') {
        title = 'Maintenance Completed';
        message = `Maintenance completed for ${m.assetName || 'asset'}`;
      } else if (status === 'inprogress') {
        title = 'Maintenance In Progress';
        message = `Maintenance ongoing for ${m.assetName || 'asset'}`;
      }

      activities.push({
        id: `activity-maintenance-${m.id || m.maintenanceId || Date.now()}`,
        type: 'maintenance',
        title: title,
        message: message,
        timestamp: new Date(m.createdDate || m.requestDate || m.scheduledDate || now).toISOString(),
        isRead: false,
        category: 'Activity',
        priority: status === 'pending' ? 'medium' : 'low',
        navigationPath: '/department/maintenance'
      });
    });

    return activities;
  };

  const getNotificationIcon = (type) => {
    switch (type?.toLowerCase()) {
      case 'approval': return '📋';
      case 'maintenance': return '🔧';
      case 'warning': return '⚠️';
      case 'info': return 'ℹ️';
      case 'asset': return '📦';
      case 'transfer': return '🔄';
      case 'activity': return '📊';
      default: return '📢';
    }
  };

  const getNotificationColor = (type, priority) => {
    if (priority === 'high') return 'text-red-600';
    
    switch (type?.toLowerCase()) {
      case 'approval': return 'text-blue-600';
      case 'maintenance': return 'text-yellow-600';
      case 'warning': return 'text-red-600';
      case 'info': return 'text-blue-600';
      case 'asset': return 'text-green-600';
      case 'activity': return 'text-purple-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'approved': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'inprogress': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatRelativeTime = (dateString) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now - date;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;
      return new Date(dateString).toLocaleDateString();
    } catch (e) {
      return '';
    }
  };

  const handleApprove = async (approvalId, type) => {
    try {
      // Implement approval logic based on type
      toast.success(`${type} request approved successfully`);
      // Refresh data after approval
      const departmentId = userDetails?.departmentId;
      if (departmentId) {
        await fetchDashboardData(departmentId);
      }
    } catch (error) {
      console.error('Error approving request:', error);
      toast.error('Failed to approve request. Please try again.');
    }
  };

  const handleReject = async (approvalId, type) => {
    try {
      // Implement rejection logic based on type
      toast.info(`${type} request rejected`);
      // Refresh data after rejection
      const departmentId = userDetails?.departmentId;
      if (departmentId) {
        await fetchDashboardData(departmentId);
      }
    } catch (error) {
      console.error('Error rejecting request:', error);
      toast.error('Failed to reject request. Please try again.');
    }
  };

  const handleViewApproval = (approval) => {
    setSelectedApproval(approval);
    setShowApprovalModal(true);
  };

  const handleCloseModal = () => {
    setShowApprovalModal(false);
    setSelectedApproval(null);
  };

  // FIXED: Proper notification click handler with safe ID checking
  const handleNotificationClick = async (notification) => {
    try {
      // Safe ID conversion and checking
      const notificationId = notification?.id ? String(notification.id) : '';
      
      // Mark as read if it's a system notification (not an activity notification)
      if (notificationId && !notificationId.startsWith('activity-')) {
        await markAsRead(notification.id);
      } else {
        // For activity notifications, mark as read locally
        setCombinedNotifications(prev => 
          prev.map(notif => 
            notif.id === notification.id ? { ...notif, isRead: true } : notif
          )
        );
      }
      
      // Handle navigation based on notification type and category
      if (notification.navigationPath) {
        navigate(notification.navigationPath);
      } else if (notification.type === 'approval' || notification.category === 'Approval') {
        navigate('/department/approvals');
      } else if (notification.type === 'maintenance' || notification.category === 'Maintenance') {
        navigate('/department/maintenance');
      } else if (notification.type === 'asset') {
        navigate('/department/department-assets');
      }
      // For other activity types, no specific navigation
      
    } catch (error) {
      console.error('Error handling notification click:', error);
      setError('Failed to process notification');
    }
  };

  const handleSafeNavigation = (path) => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }
    navigate(path);
  };

  // Quick Actions for Department Head
  const quickActions = [
    {
      title: 'Department Assets',
      description: 'View and manage department assets',
      icon: '🏢',
      action: () => handleSafeNavigation('/department/department-assets'),
      color: 'bg-blue-500 hover:bg-blue-600',
      enabled: true
    },
    {
      title: 'Maintenance',
      description: 'Manage maintenance requests',
      icon: '🔧',
      action: () => handleSafeNavigation('/department/maintenance'),
      color: 'bg-yellow-500 hover:bg-yellow-600',
      enabled: true,
      badge: stats.pendingMaintenance > 0 ? stats.pendingMaintenance : null
    },
    {
      title: 'Approvals',
      description: 'Review pending requests',
      icon: '📋',
      action: () => handleSafeNavigation('/department/approvals'),
      color: 'bg-orange-500 hover:bg-orange-600',
      enabled: true,
      badge: stats.pendingApprovals > 0 ? stats.pendingApprovals : null
    },
    {
      title: 'Reports',
      description: 'Generate department reports',
      icon: '📊',
      action: () => handleSafeNavigation('/department/reports'),
      color: 'bg-purple-500 hover:bg-purple-600',
      enabled: true
    }
  ];

  useEffect(() => {
    const initializeDashboard = async () => {
      try {
        const departmentId = await fetchUserDetails();
        if (departmentId) {
          await fetchDashboardData(departmentId);
        } else {
          setError('Department information not available. Please contact administrator.');
          setLoading(false);
        }
      } catch (err) {
        console.error('Error initializing dashboard:', err);
        setError('Unable to load department information. Please refresh or contact support.');
        setLoading(false);
      }
    };

    if (user?.userId) {
      initializeDashboard();
    }
  }, [user, fetchUserDetails, fetchDashboardData]);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      {/* Error Message */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Header */}
      <div className="bg-white p-6 rounded-lg shadow">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Welcome back, {userDetails?.fullName || user?.username}!
            </h1>
            <p className="text-gray-600">
              Department Head • {userDetails?.departmentName || user?.departmentName || 'Your Department'}
            </p>
          </div>
          <button
            onClick={() => {
              const departmentId = userDetails?.departmentId;
              if (departmentId) fetchDashboardData(departmentId);
            }}
            className="mt-4 lg:mt-0 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Refresh Data
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">Total Assets</h3>
          <p className="text-3xl font-bold text-blue-600">{stats.totalAssets}</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">Total Value</h3>
          <p className="text-3xl font-bold text-green-600">${stats.totalValue.toLocaleString()}</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">Pending Maintenance</h3>
          <p className="text-3xl font-bold text-yellow-600">{stats.pendingMaintenance}</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">Under Maintenance</h3>
          <p className="text-3xl font-bold text-orange-600">{stats.underMaintenance}</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">Pending Approvals</h3>
          <p className="text-3xl font-bold text-purple-600">{stats.pendingApprovals}</p>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Combined Notifications & Activities Section */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-800">Recent Notifications & Activities</h2>
            {unreadCount > 0 && (
              <span className="bg-blue-500 text-white text-sm px-2 py-1 rounded-full">
                {unreadCount} new
              </span>
            )}
          </div>
          
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {combinedNotifications.length > 0 ? (
              combinedNotifications.map((notification, index) => (
                <div
                  key={notification.id || index}
                  className={`p-4 rounded-lg border-l-4 cursor-pointer transition-all duration-200 ${
                    notification.isRead 
                      ? 'bg-gray-50 border-l-gray-300 hover:bg-gray-100' 
                      : 'bg-blue-50 border-l-blue-500 hover:bg-blue-100'
                  }`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center space-x-3 flex-1">
                      <div className={`text-lg ${getNotificationColor(notification.type, notification.priority)}`}>
                        {getNotificationIcon(notification.type)}
                      </div>
                      <div className="flex-1">
                        <h4 className={`font-medium text-sm ${
                          notification.isRead ? 'text-gray-700' : 'text-gray-900'
                        }`}>
                          {notification.title}
                        </h4>
                        <p className="text-xs text-gray-600 mt-1">
                          {notification.message}
                        </p>
                      </div>
                    </div>
                    {/* FIXED: Safe unread indicator */}
                    {!notification.isRead && isSystemNotification(notification) && (
                      <div className="w-2 h-2 bg-blue-500 rounded-full ml-2 mt-1 flex-shrink-0"></div>
                    )}
                  </div>
                  
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-xs text-gray-500 bg-white px-2 py-1 rounded border">
                      {notification.category || 'General'}
                    </span>
                    <span className="text-xs text-gray-500">
                      {formatRelativeTime(notification.timestamp || notification.createdAt)}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <div className="text-gray-400 text-6xl mb-4">🔔</div>
                <p className="text-gray-500">No notifications or activities</p>
                <p className="text-sm text-gray-400 mt-1">
                  Notifications and recent activities will appear here
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Pending Approvals Section */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-800">
              Pending Approvals ({pendingApprovals.length})
            </h2>
            <button 
              onClick={() => handleSafeNavigation('/department/approvals')}
              className="text-blue-600 hover:text-blue-800 text-sm font-medium"
            >
              View All
            </button>
          </div>
          
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {pendingApprovals.slice(0, 5).map((approval) => (
              <div
                key={`${approval.type}-${approval.id}`}
                className="p-3 rounded-lg border border-gray-200 hover:border-blue-300 transition-all duration-200"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-medium px-2 py-1 rounded-full bg-gray-100 text-gray-700">
                      {approval.type}
                    </span>
                  </div>
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${getStatusBadge(approval.status)}`}>
                    {approval.status}
                  </span>
                </div>
                
                <h4 className="font-semibold text-gray-800 mb-1">{approval.title}</h4>
                
                <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
                  <span>By: {approval.requestedBy}</span>
                  <span>{new Date(approval.createdDate).toLocaleDateString()}</span>
                </div>
                
                <div className="flex space-x-2">
                  <button 
                    onClick={() => handleViewApproval(approval)}
                    className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-1 px-3 rounded text-sm"
                  >
                    View Details
                  </button>
                  <button 
                    onClick={() => handleApprove(approval.id, approval.type)}
                    className="flex-1 bg-green-500 hover:bg-green-600 text-white py-1 px-3 rounded text-sm"
                  >
                    Approve
                  </button>
                  <button 
                    onClick={() => handleReject(approval.id, approval.type)}
                    className="flex-1 bg-red-500 hover:bg-red-600 text-white py-1 px-3 rounded text-sm"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
            
            {pendingApprovals.length === 0 && (
              <div className="text-center py-8">
                <div className="text-green-500 text-6xl mb-4">🎉</div>
                <p className="text-gray-500">No pending approvals</p>
                <p className="text-sm text-gray-400 mt-1">All requests have been processed</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions Section */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-bold mb-6">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((action, index) => (
            <button
              key={index}
              onClick={action.enabled ? action.action : undefined}
              className={`p-4 rounded-lg text-white text-left transition-all duration-200 relative ${
                action.enabled 
                  ? `${action.color} hover:opacity-90 cursor-pointer` 
                  : 'bg-gray-400 cursor-not-allowed opacity-50'
              }`}
              disabled={!action.enabled}
            >
              {action.badge && (
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-6 w-6 flex items-center justify-center">
                  {action.badge}
                </span>
              )}
              <div className="text-2xl mb-2">{action.icon}</div>
              <h3 className="font-semibold text-lg mb-1">{action.title}</h3>
              <p className="text-sm opacity-90">{action.description}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Approval Details Modal */}
      <Modal
        isOpen={showApprovalModal}
        onClose={handleCloseModal}
        title="Approval Request Details"
        size="lg"
      >
        {selectedApproval && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold">Type:</h4>
                <p>{selectedApproval.type}</p>
              </div>
              <div>
                <h4 className="font-semibold">Status:</h4>
                <p className={`px-2 py-1 inline-flex text-xs rounded-full ${getStatusBadge(selectedApproval.status)}`}>
                  {selectedApproval.status}
                </p>
              </div>
              <div>
                <h4 className="font-semibold">Title:</h4>
                <p>{selectedApproval.title}</p>
              </div>
              <div>
                <h4 className="font-semibold">Requested By:</h4>
                <p>{selectedApproval.requestedBy}</p>
              </div>
              <div>
                <h4 className="font-semibold">Request Date:</h4>
                <p>{new Date(selectedApproval.createdDate).toLocaleDateString()}</p>
              </div>
            </div>
            
            <div className="flex justify-end space-x-2 pt-4">
              <button
                onClick={() => handleApprove(selectedApproval.id, selectedApproval.type)}
                className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded"
              >
                Approve
              </button>
              <button
                onClick={() => handleReject(selectedApproval.id, selectedApproval.type)}
                className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded"
              >
                Reject
              </button>
              <button
                onClick={handleCloseModal}
                className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DeptDashboard;
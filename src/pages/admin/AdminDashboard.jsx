// pages/admin/AdminDashboard.jsx
import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { assetService } from '../../services/assetService';
import { userService } from '../../services/userService';
import { useNotifications } from '../../hooks/useNotifications';

const AdminDashboard = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalAssets: 0,
    activeUsers: 0,
    pendingMaintenance: 0,
    pendingApprovals: 0,
    pendingTransfers: 0
  });
  const [combinedNotifications, setCombinedNotifications] = useState([]);
  const [approvalRequests, setApprovalRequests] = useState([]);
  const [transferRequests, setTransferRequests] = useState([]);
  const [error, setError] = useState('');
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [selectedTransfer, setSelectedTransfer] = useState(null);
  const [showAssetModal, setShowAssetModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);

  // Use the notification hook
  const { notifications: systemNotifications, unreadCount, markAsRead } = useNotifications();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Combine system notifications with recent activities
  useEffect(() => {
    if (systemNotifications.length > 0) {
      setCombinedNotifications(systemNotifications.slice(0, 8)); // Show latest 8
    }
  }, [systemNotifications]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Fetch all data in parallel
      const [assetsResponse, usersResponse, transfersResponse] = await Promise.all([
        assetService.getAssets(),
        userService.getUsers(),
        assetService.getTransfers()
      ]);

      // Extract data from responses
      let allAssets = [];
      let allUsers = [];
      let allTransfers = [];

      // Handle assets response
      if (Array.isArray(assetsResponse.data)) {
        allAssets = assetsResponse.data;
      } else if (assetsResponse.data && Array.isArray(assetsResponse.data.data)) {
        allAssets = assetsResponse.data.data;
      } else if (assetsResponse.data && Array.isArray(assetsResponse.data.items)) {
        allAssets = assetsResponse.data.items;
      }

      // Handle users response
      if (Array.isArray(usersResponse.data)) {
        allUsers = usersResponse.data;
      } else if (usersResponse.data && Array.isArray(usersResponse.data.data)) {
        allUsers = usersResponse.data.data;
      } else if (usersResponse.data && Array.isArray(usersResponse.data.items)) {
        allUsers = usersResponse.data.items;
      }

      // Handle transfers response
      if (Array.isArray(transfersResponse)) {
        allTransfers = transfersResponse;
      } else if (transfersResponse.data && Array.isArray(transfersResponse.data)) {
        allTransfers = transfersResponse.data;
      } else if (transfersResponse.success && Array.isArray(transfersResponse.data)) {
        allTransfers = transfersResponse.data;
      }

      // Filter pending assets for registration approval
      const pendingAssets = allAssets.filter(asset => 
        asset.status === 'Pending' || asset.status === 'PendingApproval'
      );

      // Filter pending transfers (cross-department transfers that need admin approval)
      const pendingTransfers = allTransfers.filter(transfer => 
        (transfer.status === 0 || transfer.status === 'Pending') && 
        transfer.isCrossDepartment
      );

      // Update stats with real data
      setStats({
        totalAssets: allAssets.length,
        activeUsers: allUsers.filter(u => u.status === 'Active' || u.isActive).length,
        pendingMaintenance: 0, // You'll need to implement maintenance service
        pendingApprovals: pendingAssets.length,
        pendingTransfers: pendingTransfers.length
      });

      // Format asset approval requests
      const formattedAssetApprovals = pendingAssets.map(asset => ({
        id: asset.assetId || asset.id,
        type: 'Asset Registration',
        status: asset.status || 'Pending',
        title: asset.assetName || 'Unnamed Asset',
        requestedBy: asset.requestedBy || asset.requestedByUser || 'Unknown',
        createdDate: asset.requestedDate || asset.createdDate || new Date(),
        assetData: asset
      }));

      // Format transfer approval requests
      const formattedTransferApprovals = pendingTransfers.map(transfer => ({
        id: transfer.transferId,
        type: 'Asset Transfer',
        subType: transfer.isCrossDepartment ? 'Cross-Department' : 'Within Department',
        status: transfer.status || 'Pending',
        title: `Transfer: ${transfer.assetName || 'Unknown Asset'}`,
        description: `From ${transfer.fromLocationName} to ${transfer.toLocationName}`,
        requestedBy: transfer.requestedBy || 'Unknown User',
        createdDate: transfer.requestedDate || new Date(),
        transferData: transfer
      }));

      // Combine all approval requests
      const allApprovalRequests = [...formattedAssetApprovals, ...formattedTransferApprovals]
        .sort((a, b) => new Date(b.createdDate) - new Date(a.createdDate))
        .slice(0, 8); // Show latest 8 requests

      setApprovalRequests(allApprovalRequests);
      setTransferRequests(pendingTransfers);

      // Generate recent activities from transfers and convert to notification format
      const recentTransfers = allTransfers
        .filter(t => t.status === 1 || t.status === 'Approved' || t.status === 2 || t.status === 'Rejected')
        .sort((a, b) => new Date(b.approvalDate || b.requestedDate) - new Date(a.approvalDate || a.requestedDate))
        .slice(0, 5); // Show latest 5 activities

      const recentActivitiesAsNotifications = recentTransfers.map(transfer => ({
        id: `transfer-${transfer.transferId}`,
        type: 'transfer',
        title: transfer.status === 1 || transfer.status === 'Approved' ? 'Asset Transfer Approved' : 'Transfer Rejected',
        message: `${transfer.assetName} moved from ${transfer.fromLocationName} to ${transfer.toLocationName}`,
        timestamp: transfer.approvalDate || transfer.requestedDate,
        isRead: false,
        category: 'Activity',
        priority: transfer.isCrossDepartment ? 'high' : 'medium'
      }));

      // Combine with system notifications and sort by timestamp
      const allNotifications = [
        ...systemNotifications,
        ...recentActivitiesAsNotifications
      ].sort((a, b) => new Date(b.timestamp || b.createdAt) - new Date(a.timestamp || a.createdAt))
       .slice(0, 8); // Show latest 8 total

      setCombinedNotifications(allNotifications);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setError('Failed to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getNotificationIcon = (type) => {
    switch (type?.toLowerCase()) {
      case 'approval': return '📋';
      case 'maintenance': return '🔧';
      case 'warning': return '⚠️';
      case 'info': return 'ℹ️';
      case 'assigned': return '📦';
      case 'transfer': return '🔄';
      case 'disposal': return '🗑️';
      case 'vendor': return '🏢';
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
      case 'transfer': return 'text-purple-600';
      case 'activity': return 'text-green-600';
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

  const handleApprove = async (requestId, type) => {
    try {
      if (type === 'Asset Registration') {
        await assetService.approveAsset(requestId, 'approve');
      } else if (type === 'Asset Transfer') {
        await assetService.approveTransfer(requestId);
      }
      // Refresh data after approval
      fetchDashboardData();
    } catch (error) {
      console.error('Error approving request:', error);
      setError('Failed to approve request. Please try again.');
    }
  };

  const handleReject = async (requestId, type) => {
    try {
      if (type === 'Asset Registration') {
        await assetService.approveAsset(requestId, 'reject');
      } else if (type === 'Asset Transfer') {
        // For transfers, we need a rejection reason - navigate to transfers page
        navigate('/admin/asset-transfers');
        return;
      }
      // Refresh data after rejection
      fetchDashboardData();
    } catch (error) {
      console.error('Error rejecting request:', error);
      setError('Failed to reject request. Please try again.');
    }
  };

  const handleViewAsset = (assetData) => {
    setSelectedAsset(assetData);
    setShowAssetModal(true);
  };

  const handleViewTransfer = (transferData) => {
    setSelectedTransfer(transferData);
    setShowTransferModal(true);
  };

  const handleCloseModal = () => {
    setShowAssetModal(false);
    setShowTransferModal(false);
    setSelectedAsset(null);
    setSelectedTransfer(null);
  };

  const handleSafeNavigation = (path) => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }
    navigate(path);
  };

  const handleNotificationClick = async (notification) => {
    try {
      // Convert id to string before checking
      const notificationId = String(notification.id || '');
      
      // Mark as read if it's a system notification (not a transfer notification)
      if (notification.id && !notificationId.startsWith('transfer-') && !notificationId.startsWith('activity-')) {
        await markAsRead(notification.id);
      }
      
      // Handle navigation based on notification type and category
      if (notification.type === 'transfer' || notification.category === 'Activity') {
        navigate('/admin/asset-transfers');
      } else if (notification.type === 'approval') {
        navigate('/admin/asset-transfers');
      } else if (notification.type === 'maintenance') {
        navigate('/admin/maintenance');
      } else {
        // Default fallback - stay on current page for unknown types
        return;
      }
      
    } catch (error) {
      console.error('Error handling notification click:', error);
      setError('Failed to process notification');
    }
  };

  // Quick Actions - Updated to include transfers
  const quickActions = [
    {
      title: 'Add New Asset',
      description: 'Register a new asset to the system',
      icon: '➕',
      action: () => handleSafeNavigation('/admin/assets/register'),
      color: 'bg-blue-500 hover:bg-blue-600',
      enabled: true
    },
    {
      title: 'All Assets',
      description: 'View and manage all assets',
      icon: '📦',
      action: () => handleSafeNavigation('/admin/assets'),
      color: 'bg-indigo-500 hover:bg-indigo-600',
      enabled: true
    },
    {
      title: 'Manage Transfers',
      description: 'Approve and manage asset transfers',
      icon: '🔄',
      action: () => handleSafeNavigation('/admin/asset-transfers'),
      color: 'bg-purple-500 hover:bg-purple-600',
      enabled: true,
      badge: stats.pendingTransfers > 0 ? stats.pendingTransfers : null
    },
    {
      title: 'Manage Users',
      description: 'View and manage system users',
      icon: '👥',
      action: () => handleSafeNavigation('/admin/users'),
      color: 'bg-green-500 hover:bg-green-600',
      enabled: true
    }
  ];

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6 ">
      {/* Error Message */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Stats Cards - Updated with transfers */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">Total Assets</h3>
          <p className="text-3xl font-bold text-blue-600">{stats.totalAssets}</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">Active Users</h3>
          <p className="text-3xl font-bold text-green-600">{stats.activeUsers}</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">Pending Maintenance</h3>
          <p className="text-3xl font-bold text-yellow-600">{stats.pendingMaintenance}</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">Asset Approvals</h3>
          <p className="text-3xl font-bold text-orange-600">{stats.pendingApprovals}</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">Transfer Approvals</h3>
          <p className="text-3xl font-bold text-purple-600">{stats.pendingTransfers}</p>
          {stats.pendingTransfers > 0 && (
            <p className="text-xs text-purple-500 mt-1">Cross-department transfers</p>
          )}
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
                          {notification.message || notification.description}
                        </p>
                      </div>
                    </div>
                    {/* Fixed line: Convert id to string before checking */}
                    {!notification.isRead && !String(notification.id || '').startsWith('transfer-') && (
                      <div className="w-2 h-2 bg-blue-500 rounded-full ml-2 mt-1 flex-shrink-0"></div>
                    )}
                  </div>
                  
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-xs text-gray-500 bg-white px-2 py-1 rounded border">
                      {notification.category || notification.type || 'General'}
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

        {/* Approval Requests Section */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-800">
              Pending Approvals ({approvalRequests.length})
            </h2>
            <button 
              onClick={() => handleSafeNavigation('/admin/asset-transfers')}
              className="text-blue-600 hover:text-blue-800 text-sm font-medium"
            >
              View All
            </button>
          </div>
          
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {approvalRequests.slice(0, 5).map((request) => (
              <div
                key={`${request.type}-${request.id}`}
                className="p-3 rounded-lg border border-gray-200 hover:border-blue-300 transition-all duration-200"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-medium px-2 py-1 rounded-full bg-gray-100 text-gray-700">
                      {request.type}
                    </span>
                    {request.subType && (
                      <span className="text-xs font-medium px-2 py-1 rounded-full bg-purple-100 text-purple-700">
                        {request.subType}
                      </span>
                    )}
                  </div>
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${getStatusBadge(request.status)}`}>
                    {request.status}
                  </span>
                </div>
                
                <h4 className="font-semibold text-gray-800 mb-1">{request.title}</h4>
                {request.description && (
                  <p className="text-sm text-gray-600 mb-2">{request.description}</p>
                )}
                
                <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
                  <span>By: {request.requestedBy}</span>
                  <span>{new Date(request.createdDate).toLocaleDateString()}</span>
                </div>
                
                <div className="flex space-x-2">
                  <button 
                    onClick={() => request.type === 'Asset Registration' ? handleViewAsset(request.assetData) : handleViewTransfer(request.transferData)}
                    className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-1 px-3 rounded text-sm"
                  >
                    View Details
                  </button>
                  <button 
                    onClick={() => handleApprove(request.id, request.type)}
                    className="flex-1 bg-green-500 hover:bg-green-600 text-white py-1 px-3 rounded text-sm"
                  >
                    Approve
                  </button>
                  <button 
                    onClick={() => handleReject(request.id, request.type)}
                    className="flex-1 bg-red-500 hover:bg-red-600 text-white py-1 px-3 rounded text-sm"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
            
            {approvalRequests.length === 0 && (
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

      {/* Asset Details Modal */}
      <Modal
        isOpen={showAssetModal}
        onClose={handleCloseModal}
        title="Asset Details"
        size="lg"
      >
        {selectedAsset && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold">Asset Name:</h4>
                <p>{selectedAsset.assetName || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold">Asset Code:</h4>
                <p>{selectedAsset.assetCode || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold">Serial Number:</h4>
                <p>{selectedAsset.serialNumber || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold">Purchase Cost:</h4>
                <p>${selectedAsset.purchaseCost || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold">Purchase Date:</h4>
                <p>{selectedAsset.purchaseDate ? new Date(selectedAsset.purchaseDate).toLocaleDateString() : 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold">Status:</h4>
                <p className={`px-2 py-1 inline-flex text-xs rounded-full ${getStatusBadge(selectedAsset.status)}`}>
                  {selectedAsset.status || 'Unknown'}
                </p>
              </div>
              <div>
                <h4 className="font-semibold">Category:</h4>
                <p>{selectedAsset.categoryName || selectedAsset.assetCategoryId || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold">Vendor:</h4>
                <p>{selectedAsset.vendorName || selectedAsset.vendorId || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold">Location:</h4>
                <p>{selectedAsset.locationName || selectedAsset.locationId || 'N/A'}</p>
              </div>
              <div className="col-span-2">
                <h4 className="font-semibold">Description:</h4>
                <p>{selectedAsset.description || 'No description available'}</p>
              </div>
            </div>
            
            <div className="flex justify-end space-x-2 pt-4">
              <button
                onClick={() => handleApprove(selectedAsset.assetId || selectedAsset.id, 'Asset Registration')}
                className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded"
              >
                Approve
              </button>
              <button
                onClick={() => handleReject(selectedAsset.assetId || selectedAsset.id, 'Asset Registration')}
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

      {/* Transfer Details Modal */}
      <Modal
        isOpen={showTransferModal}
        onClose={handleCloseModal}
        title="Transfer Request Details"
        size="lg"
      >
        {selectedTransfer && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold">Asset:</h4>
                <p>{selectedTransfer.assetName || 'Unknown Asset'}</p>
              </div>
              <div>
                <h4 className="font-semibold">From Location:</h4>
                <p>{selectedTransfer.fromLocationName || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold">To Location:</h4>
                <p>{selectedTransfer.toLocationName || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold">Requested By:</h4>
                <p>{selectedTransfer.requestedBy || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold">Request Date:</h4>
                <p>{new Date(selectedTransfer.requestedDate).toLocaleDateString()}</p>
              </div>
              <div>
                <h4 className="font-semibold">Transfer Type:</h4>
                <p className={`px-2 py-1 inline-flex text-xs rounded-full ${
                  selectedTransfer.isCrossDepartment ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                }`}>
                  {selectedTransfer.isCrossDepartment ? 'Cross-Department' : 'Within Department'}
                </p>
              </div>
              {selectedTransfer.isCrossDepartment && (
                <div className="col-span-2 bg-yellow-50 border border-yellow-200 p-3 rounded">
                  <p className="text-yellow-800 text-sm">
                    <strong>⚠️ Cross-Department Transfer:</strong> Approving this transfer will change the asset's department ownership.
                  </p>
                </div>
              )}
              <div className="col-span-2">
                <h4 className="font-semibold">Description:</h4>
                <p>{selectedTransfer.description || 'No description provided'}</p>
              </div>
            </div>
            
            <div className="flex justify-end space-x-2 pt-4">
              <button
                onClick={() => handleApprove(selectedTransfer.transferId, 'Asset Transfer')}
                className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded"
              >
                Approve Transfer
              </button>
              <button
                onClick={() => handleSafeNavigation('/admin/asset-transfers')}
                className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded"
              >
                Manage in Transfers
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

export default AdminDashboard;
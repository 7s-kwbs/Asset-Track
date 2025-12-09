// src/pages/staff/StaffDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { assetService } from '../../services/assetService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const StaffDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState({
    myAssetsCount: 0,
    pendingRequestsCount: 0,
    recentActivity: [],
    isLoading: true
  });

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  const fetchDashboardData = async () => {
    if (!user?.userId) return;

    try {
      setDashboardData(prev => ({ ...prev, isLoading: true }));

      // Fetch my assets
      const assetsResponse = await assetService.getMyAssets();
      const myAssets = assetsResponse.data?.data || assetsResponse.data || [];
      
      // Fetch transfer requests
      const transfersResponse = await assetService.getTransfers();
      const allTransfers = transfersResponse.data?.data || transfersResponse.data || [];
      const myPendingTransfers = allTransfers.filter(transfer => 
        (transfer.requestedBy === user?.username || transfer.requestedById === user?.userId) &&
        (transfer.status === 0 || transfer.status === 'Pending')
      );

      // Fetch disposal requests
      const disposalsResponse = await assetService.getDisposals();
      const allDisposals = disposalsResponse.data?.data || disposalsResponse.data || [];
      const myPendingDisposals = allDisposals.filter(disposal => 
        (disposal.requestedBy === user?.username || disposal.requestedById === user?.userId) &&
        (disposal.status === 0 || disposal.status === 'Pending')
      );

      // Combine pending requests
      const totalPendingRequests = myPendingTransfers.length + myPendingDisposals.length;

      // Generate recent activity from transfers and disposals
      const recentTransfers = allTransfers
        .filter(transfer => transfer.requestedBy === user?.username || transfer.requestedById === user?.userId)
        .slice(0, 5)
        .map(transfer => ({
          id: transfer.transferId,
          type: 'transfer',
          title: `${transfer.assetName || 'Asset'} transfer request`,
          status: transfer.status,
          date: transfer.requestedDate || transfer.createdDate,
          assetName: transfer.assetName
        }));

      const recentDisposals = allDisposals
        .filter(disposal => disposal.requestedBy === user?.username || disposal.requestedById === user?.userId)
        .slice(0, 5)
        .map(disposal => ({
          id: disposal.disposalId,
          type: 'disposal',
          title: `${disposal.assetName || 'Asset'} disposal request`,
          status: disposal.status,
          date: disposal.requestedDate || disposal.createdDate,
          assetName: disposal.assetName
        }));

      // Combine and sort recent activity
      const recentActivity = [...recentTransfers, ...recentDisposals]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5);

      setDashboardData({
        myAssetsCount: myAssets.length,
        pendingRequestsCount: totalPendingRequests,
        recentActivity,
        isLoading: false
      });

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setDashboardData(prev => ({ ...prev, isLoading: false }));
    }
  };

  const handleViewMyAssets = () => {
    navigate('/staff/staffAsset');
  };

  const handleRequestAsset = () => {
    navigate('/staff/AssetRegistration');
  };

  const handleReportIssue = () => {
    navigate('/staff/AssetMaintenance');
  };

  const handleViewAllAssets = () => {
    navigate('/staff/allAssets');
  };

  const handleViewRequests = () => {
    navigate('/staff/requests');
  };

  const getStatusDisplay = (status) => {
    if (typeof status === 'string') return status;
    
    switch (status) {
      case 0: return 'Pending';
      case 1: return 'Approved';
      case 2: return 'Rejected';
      case 3: return 'Completed';
      default: return 'Unknown';
    }
  };

  const getStatusColor = (status) => {
    const statusValue = typeof status === 'string' ? status.toLowerCase() : status.toString();
    
    switch (statusValue) {
      case '0':
      case 'pending': return 'bg-yellow-500';
      case '1':
      case 'approved': return 'bg-green-500';
      case '2':
      case 'rejected': return 'bg-red-500';
      case '3':
      case 'completed': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  const getActivityIcon = (type) => {
    switch (type) {
      case 'transfer': return '🔄';
      case 'disposal': return '🗑️';
      default: return '📝';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Recently';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    
    return date.toLocaleDateString();
  };

  if (dashboardData.isLoading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-6">
          <LoadingSpinner />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Welcome Section */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">
              Welcome back, {user?.fullName || user?.username}!
            </h1>
            <p className="text-gray-600">
              {user?.departmentName ? `Department: ${user.departmentName}` : 'Staff Dashboard'}
            </p>
          </div>
          <div className="mt-4 md:mt-0">
            <button 
              onClick={fetchDashboardData}
              className="bg-gray-100 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-200 transition-colors text-sm"
            >
              🔄 Refresh Data
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-blue-800 mb-2">My Assets</h3>
              <p className="text-3xl font-bold text-blue-600">{dashboardData.myAssetsCount}</p>
            </div>
            <div className="text-blue-400 text-2xl">💻</div>
          </div>
          <p className="text-sm text-blue-600 mt-2">Assets assigned to you</p>
        </div>
        
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-6 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-orange-800 mb-2">Pending Requests</h3>
              <p className="text-3xl font-bold text-orange-600">{dashboardData.pendingRequestsCount}</p>
            </div>
            <div className="text-orange-400 text-2xl">⏳</div>
          </div>
          <p className="text-sm text-orange-600 mt-2">Awaiting approval</p>
        </div>
        
        <div className="bg-green-50 border border-green-200 rounded-lg p-6 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-green-800 mb-2">Quick Access</h3>
              <p className="text-lg font-bold text-green-600">Actions</p>
            </div>
            <div className="text-green-400 text-2xl">⚡</div>
          </div>
          <p className="text-sm text-green-600 mt-2">Manage your assets</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="font-semibold text-gray-800 mb-4 text-lg">Quick Actions</h3>
          <div className="space-y-3">
            <button 
              onClick={handleViewMyAssets}
              className="w-full bg-blue-600 text-white px-4 py-3 rounded-md hover:bg-blue-700 transition-colors flex items-center justify-between"
            >
              <span>View My Assigned Assets</span>
              <span>→</span>
            </button>
            
            <button 
              onClick={handleRequestAsset}
              className="w-full bg-green-600 text-white px-4 py-3 rounded-md hover:bg-green-700 transition-colors flex items-center justify-between"
            >
              <span>Request New Asset</span>
              <span>→</span>
            </button>
            
            <button 
              onClick={handleReportIssue}
              className="w-full bg-red-600 text-white px-4 py-3 rounded-md hover:bg-red-700 transition-colors flex items-center justify-between"
            >
              <span>Report Maintenance Issue</span>
              <span>→</span>
            </button>
            
            <button 
              onClick={handleViewAllAssets}
              className="w-full bg-purple-600 text-white px-4 py-3 rounded-md hover:bg-purple-700 transition-colors flex items-center justify-between"
            >
              <span>Browse All Assets</span>
              <span>→</span>
            </button>

            {dashboardData.pendingRequestsCount > 0 && (
              <button 
                onClick={handleViewRequests}
                className="w-full bg-orange-600 text-white px-4 py-3 rounded-md hover:bg-orange-700 transition-colors flex items-center justify-between"
              >
                <span>View My Requests ({dashboardData.pendingRequestsCount})</span>
                <span>→</span>
              </button>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-gray-800 text-lg">Recent Activity</h3>
            <span className="text-sm text-gray-500">
              {dashboardData.recentActivity.length} items
            </span>
          </div>
          
          {dashboardData.recentActivity.length > 0 ? (
            <div className="space-y-3">
              {dashboardData.recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <div className="text-lg mr-3">{getActivityIcon(activity.type)}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">
                      {activity.title}
                    </p>
                    <div className="flex items-center space-x-2 mt-1">
                      <span className={`w-2 h-2 rounded-full ${getStatusColor(activity.status)}`}></span>
                      <span className="text-xs text-gray-500 capitalize">
                        {getStatusDisplay(activity.status)}
                      </span>
                      <span className="text-xs text-gray-400">•</span>
                      <span className="text-xs text-gray-500">
                        {formatDate(activity.date)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="text-gray-300 text-4xl mb-3">📋</div>
              <p className="text-gray-500">No recent activity</p>
              <p className="text-sm text-gray-400 mt-1">Your requests will appear here</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StaffDashboard;
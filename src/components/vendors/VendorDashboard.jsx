// src/components/vendors/VendorDashboard.jsx
import React from 'react';
import { useAuth } from '../../hooks/useAuth';

const VendorDashboard = ({ stats, onTabChange }) => {
  const { user } = useAuth();

  const statCards = [
    {
      title: 'Total Vendors',
      value: stats.totalVendors || 0,
      icon: '🏢',
      color: 'blue'
    },
    {
      title: 'Approved Vendors',
      value: stats.approvedVendors || 0,
      icon: '✅',
      color: 'green'
    },
    {
      title: 'Pending Approval',
      value: stats.pendingVendors || 0,
      icon: '⏳',
      color: 'yellow'
    },
    {
      title: 'Rejected Vendors',
      value: stats.rejectedVendors || 0,
      icon: '❌',
      color: 'red'
    }
  ];

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-xl font-semibold text-gray-800 mb-6">Vendor Dashboard</h2>
      
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((card, index) => (
          <div key={index} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">{card.title}</p>
                <p className="text-2xl font-bold text-gray-900">{card.value}</p>
              </div>
              <span className="text-2xl">{card.icon}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="font-semibold text-blue-800 mb-2">Quick Actions</h3>
          <div className="space-y-2">
            <button
              onClick={() => onTabChange('registration')}
              className="w-full bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
            >
              + Register New Vendor
            </button>
            <button
              onClick={() => onTabChange('approval')}
              className="w-full bg-yellow-600 text-white px-4 py-2 rounded-md hover:bg-yellow-700 transition-colors"
            >
              ⏳ Review Pending Approvals
            </button>
          </div>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <h3 className="font-semibold text-green-800 mb-2">Recent Activity</h3>
          <div className="text-sm text-gray-600">
            <p>• Last vendor registered: {stats.lastRegistered || 'N/A'}</p>
            <p>• Total vendors this month: {stats.thisMonth || 0}</p>
            <p>• Approval rate: {stats.approvalRate || '0%'}</p>
          </div>
        </div>
      </div>

      {/* User Info */}
      <div className="bg-gray-100 rounded-lg p-4">
        <p className="text-sm text-gray-600">
          Logged in as: <span className="font-medium">{user?.username}</span> | 
          Role: <span className="font-medium">{user?.roleName}</span>
        </p>
      </div>
    </div>
  );
};

export default VendorDashboard;
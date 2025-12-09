// src/pages/admin/Vendor_Management.jsx
import React, { useState, useEffect } from 'react';
import VendorDashboard from '../../components/vendors/VendorDashboard';
import VendorRegistration from '../../components/vendors/VendorRegistration';
import VendorList from '../../components/vendors/VendorList';
import VendorDetail from '../../components/vendors/VendorDetail';
import { vendorService } from '../../services/vendorService';
import { toast } from 'react-toastify';

const VendorManagement = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [vendors, setVendors] = useState([]);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({});

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    try {
      setLoading(true);
      const response = await vendorService.getVendors();
      setVendors(response.data);
      calculateStats(response.data);
    } catch (error) {
      toast.error('Failed to fetch vendors');
      console.error('Error fetching vendors:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (vendorData) => {
    const totalVendors = vendorData.length;
    const approvedVendors = vendorData.filter(v => v.status === 'Approved').length;
    const pendingVendors = vendorData.filter(v => v.status === 'Pending').length;
    const rejectedVendors = vendorData.filter(v => v.status === 'Rejected').length;
    
    const lastRegistered = vendorData.length > 0 
      ? new Date(vendorData[vendorData.length - 1].createdDate).toLocaleDateString()
      : 'N/A';

    setStats({
      totalVendors,
      approvedVendors,
      pendingVendors,
      rejectedVendors,
      lastRegistered,
      thisMonth: vendorData.filter(v => {
        const created = new Date(v.createdDate);
        const now = new Date();
        return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
      }).length,
      approvalRate: totalVendors > 0 ? Math.round((approvedVendors / totalVendors) * 100) + '%' : '0%'
    });
  };

  const handleVendorCreated = (newVendor) => {
    toast.success('Vendor registered successfully!');
    fetchVendors(); // Refresh the list
    setActiveTab('list'); // Switch to list view
  };

  const handleVendorSelect = (vendor) => {
    setSelectedVendor(vendor);
  };

  const handleStatusChange = async (vendorId, status) => {
    try {
      await vendorService.approveVendor(vendorId, { status });
      toast.success(`Vendor ${status.toLowerCase()} successfully!`);
      fetchVendors(); // Refresh the list
      setSelectedVendor(null); // Close detail view
    } catch (error) {
      toast.error(error.userMessage || `Failed to ${status.toLowerCase()} vendor`);
    }
  };

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'registration', label: 'New Vendor', icon: '➕' },
    { id: 'list', label: 'Vendor List', icon: '📋' },
    { id: 'approval', label: 'Approvals', icon: '✅' }
  ];

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading vendors...</div>;
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Vendor Management</h1>
          <p className="text-gray-600">Complete vendor management system</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <span className="mr-2">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div>
        {activeTab === 'dashboard' && (
          <VendorDashboard stats={stats} onTabChange={setActiveTab} />
        )}
        
        {activeTab === 'registration' && (
          <VendorRegistration onVendorCreated={handleVendorCreated} />
        )}
        
        {activeTab === 'list' && (
          <VendorList
            vendors={vendors}
            onVendorSelect={handleVendorSelect}
            onVendorUpdate={fetchVendors}
            showActions={false}
          />
        )}
        
        {activeTab === 'approval' && (
          <VendorList
            vendors={vendors.filter(v => v.status === 'Pending')}
            onVendorSelect={handleVendorSelect}
            onVendorUpdate={fetchVendors}
            showActions={true}
          />
        )}
      </div>

      {/* Vendor Detail Modal */}
      {selectedVendor && (
        <VendorDetail
          vendor={selectedVendor}
          onClose={() => setSelectedVendor(null)}
          onStatusChange={handleStatusChange}
        />
      )}
    </div>
  );
};

export default VendorManagement;
import React, { useState, useEffect } from 'react';
import VendorRegistration from '../../components/vendors/VendorRegistration';
import VendorList from '../../components/vendors/VendorList';
import VendorDetail from '../../components/vendors/VendorDetail'; // Import the proper component
import { vendorService } from '../../services/vendorService';
import { toast } from 'react-toastify';

const StaffVendorManagement = () => {
  const [activeTab, setActiveTab] = useState('registration');
  const [vendors, setVendors] = useState([]);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    try {
      setLoading(true);
      const response = await vendorService.getVendors();
      // Staff can only see approved vendors
      const approvedVendors = response.data.filter(v => v.status === 'Approved');
      setVendors(approvedVendors);
    } catch (error) {
      toast.error('Failed to fetch vendors');
      console.error('Error fetching vendors:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVendorCreated = (newVendor) => {
    toast.success('Vendor registration request submitted successfully! It will be reviewed by the admin.');
    fetchVendors(); // Refresh the list
    setActiveTab('directory'); // Switch to directory view
  };

  const handleVendorSelect = (vendor) => {
    setSelectedVendor(vendor);
  };

  const tabs = [
    { id: 'registration', label: 'Register Vendor', icon: '➕' },
    { id: 'directory', label: 'Vendor Directory', icon: '📋' }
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
          <p className="text-gray-600">Register new vendors and view approved vendor directory</p>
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
        {activeTab === 'registration' && (
          <div>
           
            <VendorRegistration onVendorCreated={handleVendorCreated} isStaff={true} />
          </div>
        )}
        
        {activeTab === 'directory' && (
          <div>
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
              <h3 className="text-lg font-semibold text-green-800 mb-2">Approved Vendor Directory</h3>
              <p className="text-green-700">
                Browse through the list of approved vendors. You can view vendor details and contact information.
              </p>
            </div>
            <VendorList
              vendors={vendors}
              onVendorSelect={handleVendorSelect}
              showActions={false}
              showContactInfo={true}
            />
          </div>
        )}
      </div>

      {/* Vendor Detail Modal - Use the same component as admin */}
      {selectedVendor && (
        <VendorDetail
          vendor={selectedVendor}
          onClose={() => setSelectedVendor(null)}
          // Staff can't change status, so don't pass onStatusChange
        />
      )}
    </div>
  );
};

export default StaffVendorManagement;
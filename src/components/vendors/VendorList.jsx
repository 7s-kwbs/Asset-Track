// src/components/vendors/VendorList.jsx
import React, { useState } from 'react';
import Button from '../ui/Button';
import { vendorService } from '../../services/vendorService';
import { toast } from 'react-toastify';

const VendorList = ({ vendors, onVendorSelect, onVendorUpdate, showActions = true }) => {
  const [loading, setLoading] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');

  const filteredVendors = statusFilter === 'All' 
    ? vendors 
    : vendors.filter(vendor => vendor.status === statusFilter);

  const handleStatusChange = async (vendorId, newStatus) => {
    setLoading(vendorId);
    try {
      await vendorService.approveVendor(vendorId, { status: newStatus });
      toast.success(`Vendor ${newStatus.toLowerCase()} successfully!`);
      onVendorUpdate(); // Refresh the list
    } catch (error) {
      toast.error(error.userMessage || `Failed to update vendor status`);
    } finally {
      setLoading(null);
    }
  };

  const getStatusBadge = (status) => {
    const statusStyles = {
      Approved: 'bg-green-100 text-green-800 border-green-200',
      Pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      Rejected: 'bg-red-100 text-red-800 border-red-200'
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium border ${statusStyles[status] || 'bg-gray-100 text-gray-800 border-gray-200'}`}>
        {status}
      </span>
    );
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (vendors.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6 text-center">
        <p className="text-gray-500">No vendors found.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-gray-800">Vendor Directory</h2>
        
        {/* Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="All">All Statuses</option>
          <option value="Approved">Approved</option>
          <option value="Pending">Pending</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Vendor Details
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Contact Information
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status & Dates
              </th>
              {showActions && (
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredVendors.map((vendor) => (
              <tr key={vendor.vendorId} className="hover:bg-gray-50 cursor-pointer" onClick={() => onVendorSelect(vendor)}>
                <td className="px-6 py-4">
                  <div className="text-sm font-medium text-gray-900">
                    {vendor.vendorName}
                  </div>
                  <div className="text-sm text-gray-500 mt-1">
                    {vendor.address}
                  </div>
                  <div className="text-xs text-gray-400 mt-1">
                    ID: {vendor.vendorId}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm text-gray-900">{vendor.contactPerson}</div>
                  <div className="text-sm text-gray-600">{vendor.phoneNumber}</div>
                  <div className="text-sm text-gray-600">{vendor.email}</div>
                </td>
                <td className="px-6 py-4">
                  <div className="mb-2">{getStatusBadge(vendor.status)}</div>
                  <div className="text-xs text-gray-500">
                    Created: {formatDate(vendor.createdDate)}
                  </div>
                  {vendor.approvalDate && (
                    <div className="text-xs text-gray-500">
                      {vendor.status === 'Approved' ? 'Approved' : 'Rejected'}: {formatDate(vendor.approvalDate)}
                    </div>
                  )}
                </td>
                {showActions && (
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    {vendor.status === 'Pending' && (
                      <>
                        <Button
                          variant="primary"
                          size="sm"
                          loading={loading === vendor.vendorId}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStatusChange(vendor.vendorId, 'Approved');
                          }}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          loading={loading === vendor.vendorId}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStatusChange(vendor.vendorId, 'Rejected');
                          }}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                    {vendor.status !== 'Pending' && (
                      <span className="text-gray-400 text-sm">Processed</span>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 text-sm text-gray-500">
        Showing {filteredVendors.length} of {vendors.length} vendors
      </div>
    </div>
  );
};

export default VendorList;
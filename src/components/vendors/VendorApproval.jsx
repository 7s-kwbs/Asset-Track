// src/components/vendors/VendorApproval.jsx
import React, { useState, useEffect } from 'react';
import Button from '../ui/Button';
import { vendorService } from '../../services/vendorService';
import { toast } from 'react-toastify';

const VendorApproval = () => {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(null);

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    try {
      setLoading(true);
      const response = await vendorService.getVendors();
      setVendors(response.data);
    } catch (error) {
      toast.error(error.userMessage || 'Failed to fetch vendors');
      console.error('Error fetching vendors:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (vendorId, status) => {
    setApproving(vendorId);
    try {
      await vendorService.approveVendor(vendorId, status);
      toast.success(`Vendor ${status.toLowerCase()} successfully!`);
      fetchVendors(); // Refresh the list
    } catch (error) {
      toast.error(error.userMessage || `Failed to ${status.toLowerCase()} vendor`);
      console.error(`Error ${status.toLowerCase()} vendor:`, error);
    } finally {
      setApproving(null);
    }
  };

  const getStatusBadge = (status) => {
    const statusStyles = {
      Approved: 'bg-green-100 text-green-800',
      Pending: 'bg-yellow-100 text-yellow-800',
      Rejected: 'bg-red-100 text-red-800'
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusStyles[status] || 'bg-gray-100 text-gray-800'}`}>
        {status}
      </span>
    );
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading vendors...</div>;
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-xl font-semibold text-gray-800 mb-6">Vendor Approval</h2>
      
      {vendors.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          No vendors found.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Vendor
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contact Info
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Request Details
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {vendors.map((vendor) => (
                <tr key={vendor.vendorId} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {vendor.vendorName}
                    </div>
                    <div className="text-sm text-gray-500">
                      {vendor.address}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{vendor.contactPerson}</div>
                    <div className="text-sm text-gray-500">{vendor.phoneNumber}</div>
                    <div className="text-sm text-gray-500">{vendor.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(vendor.status)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">
                      Requested: {formatDate(vendor.requestedDate)}
                    </div>
                    {vendor.approvalDate && (
                      <div className="text-sm text-gray-500">
                        {vendor.status === 'Approved' ? 'Approved' : 'Rejected'}: {formatDate(vendor.approvalDate)}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    {vendor.status === 'Pending' && (
                      <>
                        <Button
                          variant="primary"
                          size="sm"
                          loading={approving === vendor.vendorId}
                          onClick={() => handleApprove(vendor.vendorId, 'Approved')}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          loading={approving === vendor.vendorId}
                          onClick={() => handleApprove(vendor.vendorId, 'Rejected')}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                    {vendor.status !== 'Pending' && (
                      <span className="text-gray-400">Processed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default VendorApproval;
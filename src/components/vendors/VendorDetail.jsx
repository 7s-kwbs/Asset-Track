// src/components/vendors/VendorDetail.jsx
import React from 'react';
import Button from '../ui/Button';

const VendorDetail = ({ vendor, onClose, onEdit, onStatusChange }) => {
  if (!vendor) return null;

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status) => {
    const statusStyles = {
      Approved: 'bg-green-100 text-green-800 border-green-200',
      Pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      Rejected: 'bg-red-100 text-red-800 border-red-200'
    };

    return (
      <span className={`px-3 py-1 rounded-full text-sm font-medium border ${statusStyles[status] || 'bg-gray-100 text-gray-800 border-gray-200'}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-800">Vendor Details</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl"
          >
            ×
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Basic Information */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Basic Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-600">Vendor Name</label>
                <p className="text-gray-900">{vendor.vendorName}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600">Status</label>
                <div className="mt-1">{getStatusBadge(vendor.status)}</div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600">Contact Person</label>
                <p className="text-gray-900">{vendor.contactPerson}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600">Vendor ID</label>
                <p className="text-gray-900">{vendor.vendorId}</p>
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Contact Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-600">Phone Number</label>
                <p className="text-gray-900">{vendor.phoneNumber}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600">Email Address</label>
                <p className="text-gray-900">{vendor.email}</p>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-600">Address</label>
                <p className="text-gray-900">{vendor.address}</p>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Timeline</h3>
            <div className="space-y-2">
              <div className="flex items-center">
                <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                <div>
                  <p className="text-sm font-medium">Registered</p>
                  <p className="text-sm text-gray-500">{formatDate(vendor.createdDate)}</p>
                  <p className="text-xs text-gray-400">By: {vendor.requestedByUser?.fullName || 'System'}</p>
                </div>
              </div>
              {vendor.approvalDate && (
                <div className="flex items-center">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                  <div>
                    <p className="text-sm font-medium">{vendor.status}</p>
                    <p className="text-sm text-gray-500">{formatDate(vendor.approvalDate)}</p>
                    <p className="text-xs text-gray-400">By: {vendor.approvedByUser?.fullName || 'Administrator'}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          {vendor.status === 'Pending' && (
            <div className="flex space-x-3 pt-4">
              <Button
                onClick={() => onStatusChange(vendor.vendorId, 'Approved')}
                variant="primary"
              >
                Approve Vendor
              </Button>
              <Button
                onClick={() => onStatusChange(vendor.vendorId, 'Rejected')}
                variant="danger"
              >
                Reject Vendor
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VendorDetail;
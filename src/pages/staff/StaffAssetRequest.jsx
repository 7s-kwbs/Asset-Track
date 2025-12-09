// src/pages/staff/StaffAssetRequest.jsx
import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { assetService } from '../../services/assetService';
import { useNavigate } from 'react-router-dom';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { toast } from 'react-toastify';

const StaffAssetRequest = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [filteredRequests, setFilteredRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  // Filter states
  const [filters, setFilters] = useState({
    requestType: 'All',
    status: 'All',
    searchTerm: ''
  });

  // Request types and statuses
  const requestTypes = ['All', 'Asset Request', 'Transfer', 'Disposal', 'Maintenance'];
  const statusTypes = ['All', 'Pending', 'Approved', 'Rejected', 'Completed', 'Cancelled'];

  useEffect(() => {
    if (user) {
      fetchAllRequests();
    }
  }, [user]);

  useEffect(() => {
    filterRequests();
  }, [requests, filters]);

  const fetchAllRequests = async () => {
    if (!user?.userId) return;

    try {
      setLoading(true);
      
      // Fetch all types of requests
      const [transfersResponse, disposalsResponse, maintenanceResponse] = await Promise.all([
        assetService.getTransfers(),
        assetService.getDisposals(),
        // Note: You might need to add maintenance service calls if available
        Promise.resolve({ data: [] }) // Placeholder for maintenance requests
      ]);

      // Process transfer requests
      const allTransfers = transfersResponse.data?.data || transfersResponse.data || [];
      const myTransfers = allTransfers.filter(transfer => 
        transfer.requestedBy === user?.username || 
        transfer.requestedById === user?.userId
      ).map(transfer => ({
        id: transfer.transferId,
        type: 'Transfer',
        title: `Transfer: ${transfer.assetName || 'Asset'}`,
        description: transfer.description,
        status: transfer.status,
        statusText: getStatusDisplay(transfer.status),
        date: transfer.requestedDate || transfer.createdDate,
        entityType: 'AssetTransfer',
        entityId: transfer.transferId,
        assetName: transfer.assetName,
        fromLocation: transfer.fromLocationName,
        toLocation: transfer.toLocationName,
        approvedBy: transfer.approvedBy,
        approvalDate: transfer.approvalDate,
        rejectionReason: transfer.rejectionReason
      }));

      // Process disposal requests
      const allDisposals = disposalsResponse.data?.data || disposalsResponse.data || [];
      const myDisposals = allDisposals.filter(disposal => 
        disposal.requestedBy === user?.username || 
        disposal.requestedById === user?.userId
      ).map(disposal => ({
        id: disposal.disposalId,
        type: 'Disposal',
        title: `Disposal: ${disposal.assetName || 'Asset'}`,
        description: disposal.reason,
        status: disposal.status,
        statusText: getStatusDisplay(disposal.status),
        date: disposal.requestedDate || disposal.createdDate,
        entityType: 'AssetDisposal',
        entityId: disposal.disposalId,
        assetName: disposal.assetName,
        disposalMethod: disposal.disposalMethod,
        disposalValue: disposal.disposalValue,
        approvedBy: disposal.approvedBy,
        approvalDate: disposal.approvalDate,
        rejectionReason: disposal.rejectionReason
      }));

      // Combine all requests and sort by date (newest first)
      const allRequests = [...myTransfers, ...myDisposals]
        .sort((a, b) => new Date(b.date) - new Date(a.date));

      setRequests(allRequests);
      
    } catch (error) {
      console.error('Error fetching requests:', error);
      toast.error('Failed to load requests');
    } finally {
      setLoading(false);
    }
  };

  const filterRequests = () => {
    let result = requests;

    // Request type filter
    if (filters.requestType !== 'All') {
      result = result.filter(request => request.type === filters.requestType);
    }

    // Status filter
    if (filters.status !== 'All') {
      result = result.filter(request => request.statusText === filters.status);
    }

    // Search filter
    if (filters.searchTerm) {
      const term = filters.searchTerm.toLowerCase();
      result = result.filter(request => 
        request.title.toLowerCase().includes(term) ||
        request.description?.toLowerCase().includes(term) ||
        request.assetName?.toLowerCase().includes(term)
      );
    }

    setFilteredRequests(result);
  };

  const handleFilterChange = (name, value) => {
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleViewDetails = (request) => {
    setSelectedRequest(request);
    setShowDetailsModal(true);
  };

  const handleCancelRequest = async (request) => {
    if (!window.confirm(`Are you sure you want to cancel this ${request.type.toLowerCase()} request?`)) {
      return;
    }

    setCancellingId(request.id);

    try {
      const token = localStorage.getItem('token');
      let response;

      // Different cancel endpoints for different request types
      if (request.type === 'Transfer') {
        try {
          response = await fetch(`https://localhost:7027/api/AssetTransfer/${request.entityId}/cancel`, {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
        } catch (firstError) {
          response = await fetch(`https://localhost:7027/api/AssetTransfer/cancel/${request.entityId}`, {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
        }
      } else if (request.type === 'Disposal') {
        try {
          response = await fetch(`https://localhost:7027/api/AssetDisposal/${request.entityId}/cancel`, {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
        } catch (firstError) {
          response = await fetch(`https://localhost:7027/api/AssetDisposal/cancel/${request.entityId}`, {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
        }
      }

      if (response?.ok) {
        const data = await response.json();
        if (data.success) {
          toast.success('Request cancelled successfully!');
          fetchAllRequests(); // Refresh the list
        } else {
          throw new Error(data.message || 'Failed to cancel request');
        }
      } else {
        throw new Error('Failed to cancel request');
      }
    } catch (error) {
      console.error('Error cancelling request:', error);
      toast.error(error.message || 'Error cancelling request');
    } finally {
      setCancellingId(null);
    }
  };

  const handleClearFilters = () => {
    setFilters({
      requestType: 'All',
      status: 'All',
      searchTerm: ''
    });
  };

  const getStatusDisplay = (status) => {
    if (typeof status === 'string') {
      return status;
    }
    
    switch (status) {
      case 0: return 'Pending';
      case 1: return 'Approved';
      case 2: return 'Rejected';
      case 3: return 'Completed';
      case 4: return 'Cancelled';
      default: return 'Unknown';
    }
  };

  const getStatusBadgeClass = (status) => {
    const statusValue = typeof status === 'string' ? status.toLowerCase() : status.toString();
    
    switch (statusValue) {
      case '0':
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case '1':
      case 'approved': return 'bg-green-100 text-green-800';
      case '2':
      case 'rejected': return 'bg-red-100 text-red-800';
      case '3':
      case 'completed': return 'bg-blue-100 text-blue-800';
      case '4':
      case 'cancelled': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getRequestIcon = (type) => {
    switch (type) {
      case 'Transfer': return '🔄';
      case 'Disposal': return '🗑️';
      case 'Maintenance': return '🔧';
      case 'Asset Request': return '💻';
      default: return '📝';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return 'N/A';
    }
  };

  const canCancelRequest = (request) => {
    return (request.status === 0 || request.status === 'Pending') && request.type !== 'Asset Request';
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">My Requests</h1>
          <p className="text-gray-600">View and manage all your asset-related requests</p>
        </div>
        <Button onClick={fetchAllRequests} variant="outline">
          🔄 Refresh
        </Button>
      </div>

      {/* Filters Section */}
      <div className="bg-white shadow-md rounded p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Filters</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Select
            label="Request Type"
            value={filters.requestType}
            onChange={(e) => handleFilterChange('requestType', e.target.value)}
            options={requestTypes.map(type => ({ value: type, label: type }))}
          />
          
          <Select
            label="Status"
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            options={statusTypes.map(status => ({ value: status, label: status }))}
          />
          
          <Input
            label="Search"
            placeholder="Search requests..."
            value={filters.searchTerm}
            onChange={(e) => handleFilterChange('searchTerm', e.target.value)}
          />
          
          <div className="flex items-end">
            <Button 
              variant="outline" 
              onClick={handleClearFilters}
              className="w-full"
            >
              Clear Filters
            </Button>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="mb-4 flex justify-between items-center">
        <p className="text-gray-600">
          Showing {filteredRequests.length} of {requests.length} requests
        </p>
        {filters.searchTerm && (
          <p className="text-sm text-gray-500">
            Filtered by: "{filters.searchTerm}"
          </p>
        )}
      </div>

      {/* Requests List */}
      <div className="bg-white shadow-md rounded overflow-hidden">
        {filteredRequests.length > 0 ? (
          <div className="divide-y divide-gray-200">
            {filteredRequests.map((request) => (
              <div key={request.id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4 flex-1">
                    <div className="text-2xl mt-1">{getRequestIcon(request.type)}</div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-800 truncate">
                          {request.title}
                        </h3>
                        <span className={`px-2 py-1 text-xs rounded-full ${getStatusBadgeClass(request.status)}`}>
                          {request.statusText}
                        </span>
                      </div>
                      
                      <p className="text-gray-600 mb-2 line-clamp-2">
                        {request.description || 'No description provided'}
                      </p>
                      
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <span>Asset: {request.assetName || 'N/A'}</span>
                        <span>•</span>
                        <span>Submitted: {formatDate(request.date)}</span>
                        {request.approvedBy && (
                          <>
                            <span>•</span>
                            <span>Approved by: {request.approvedBy}</span>
                          </>
                        )}
                      </div>

                      {/* Additional info based on request type */}
                      {request.type === 'Transfer' && request.fromLocation && (
                        <div className="mt-2 text-sm text-gray-600">
                          <span className="font-medium">Location: </span>
                          {request.fromLocation} → {request.toLocation}
                        </div>
                      )}

                      {request.type === 'Disposal' && request.disposalMethod && (
                        <div className="mt-2 text-sm text-gray-600">
                          <span className="font-medium">Method: </span>
                          {request.disposalMethod}
                          {request.disposalValue && ` • Value: $${request.disposalValue}`}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 ml-4">
                    <Button
                      onClick={() => handleViewDetails(request)}
                      variant="outline"
                      size="sm"
                    >
                      View Details
                    </Button>
                    
                    {canCancelRequest(request) && (
                      <Button
                        onClick={() => handleCancelRequest(request)}
                        variant="danger"
                        size="sm"
                        disabled={cancellingId === request.id}
                      >
                        {cancellingId === request.id ? 'Cancelling...' : 'Cancel'}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="text-gray-300 text-6xl mb-4">📋</div>
            <p className="text-gray-500 text-lg">No requests found</p>
            <p className="text-gray-400 mt-2">
              {requests.length === 0 
                ? "You haven't made any requests yet" 
                : 'No requests match your search criteria'
              }
            </p>
            {requests.length === 0 && (
              <div className="mt-6 space-x-4">
                <Button onClick={() => navigate('/staff/AssetRegistration')}>
                  Request New Asset
                </Button>
                <Button onClick={() => navigate('/staff/AssetTransfer')} variant="outline">
                  Request Transfer
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Request Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title="Request Details"
        size="lg"
      >
        {selectedRequest && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold text-gray-700">Request Type:</h4>
                <div className="flex items-center mt-1">
                  <span className="text-lg mr-2">{getRequestIcon(selectedRequest.type)}</span>
                  <span className="text-sm font-medium">{selectedRequest.type}</span>
                </div>
              </div>
              
              <div>
                <h4 className="font-semibold text-gray-700">Status:</h4>
                <div className="mt-1">
                  <span className={`px-2 py-1 text-xs rounded-full ${getStatusBadgeClass(selectedRequest.status)}`}>
                    {selectedRequest.statusText}
                  </span>
                </div>
              </div>
              
              <div>
                <h4 className="font-semibold text-gray-700">Asset:</h4>
                <p className="mt-1 text-sm">{selectedRequest.assetName || 'N/A'}</p>
              </div>
              
              <div>
                <h4 className="font-semibold text-gray-700">Submitted Date:</h4>
                <p className="mt-1 text-sm">{formatDate(selectedRequest.date)}</p>
              </div>

              {selectedRequest.approvedBy && (
                <div>
                  <h4 className="font-semibold text-gray-700">Approved By:</h4>
                  <p className="mt-1 text-sm">{selectedRequest.approvedBy}</p>
                </div>
              )}

              {selectedRequest.approvalDate && (
                <div>
                  <h4 className="font-semibold text-gray-700">Approval Date:</h4>
                  <p className="mt-1 text-sm">{formatDate(selectedRequest.approvalDate)}</p>
                </div>
              )}

              {/* Transfer-specific details */}
              {selectedRequest.type === 'Transfer' && (
                <>
                  <div>
                    <h4 className="font-semibold text-gray-700">From Location:</h4>
                    <p className="mt-1 text-sm">{selectedRequest.fromLocation || 'N/A'}</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-700">To Location:</h4>
                    <p className="mt-1 text-sm">{selectedRequest.toLocation || 'N/A'}</p>
                  </div>
                </>
              )}

              {/* Disposal-specific details */}
              {selectedRequest.type === 'Disposal' && (
                <>
                  <div>
                    <h4 className="font-semibold text-gray-700">Disposal Method:</h4>
                    <p className="mt-1 text-sm">{selectedRequest.disposalMethod || 'N/A'}</p>
                  </div>
                  {selectedRequest.disposalValue && (
                    <div>
                      <h4 className="font-semibold text-gray-700">Disposal Value:</h4>
                      <p className="mt-1 text-sm">${selectedRequest.disposalValue}</p>
                    </div>
                  )}
                </>
              )}
            </div>
            
            <div>
              <h4 className="font-semibold text-gray-700">Description:</h4>
              <div className="mt-2 p-3 bg-gray-50 rounded-md">
                <p className="text-sm text-gray-700 whitespace-pre-wrap">
                  {selectedRequest.description || 'No description provided'}
                </p>
              </div>
            </div>

            {selectedRequest.rejectionReason && (
              <div className="bg-red-50 border border-red-200 rounded-md p-4">
                <h4 className="font-semibold text-red-800 text-sm">Rejection Reason:</h4>
                <p className="text-sm text-red-700 mt-1">{selectedRequest.rejectionReason}</p>
              </div>
            )}

            {canCancelRequest(selectedRequest) && (
              <div className="flex justify-end">
                <Button
                  onClick={() => {
                    setShowDetailsModal(false);
                    handleCancelRequest(selectedRequest);
                  }}
                  variant="danger"
                  disabled={cancellingId === selectedRequest.id}
                >
                  {cancellingId === selectedRequest.id ? 'Cancelling...' : 'Cancel Request'}
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default StaffAssetRequest;
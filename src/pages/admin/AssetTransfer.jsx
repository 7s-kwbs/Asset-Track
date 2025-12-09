// src/pages/admin/AssetTransfer.jsx
import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { assetService } from '../../services/assetService';
import { locationService } from '../../services/locationService';
import { toast } from 'react-toastify';

const AssetTransfer = () => {
  const { user } = useContext(AuthContext);
  const [transfers, setTransfers] = useState([]);
  const [assets, setAssets] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showActionModal, setShowActionModal] = useState(false);
  const [selectedTransfer, setSelectedTransfer] = useState(null);
  const [actionType, setActionType] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [currentAssetLocation, setCurrentAssetLocation] = useState('');

  // Transfer request form state
  const [transferForm, setTransferForm] = useState({
    assetId: '',
    toLocationId: '',
    description: '',
    transferDate: new Date().toISOString().split('T')[0]
  });

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      
      console.log('🔄 Fetching transfer data...');

      const [transfersResponse, assetsResponse, locationsResponse] = await Promise.all([
        assetService.getTransfers(),
        assetService.getAssets(),
        locationService.getLocations()
      ]);

      console.log('🔍 Transfers API Response:', transfersResponse);

      // IMPROVED: Handle transfers response with better error checking
      let transfersData = [];
      
      // Direct array response
      if (Array.isArray(transfersResponse)) {
        transfersData = transfersResponse;
      } 
      // Wrapped in data property
      else if (transfersResponse.data && Array.isArray(transfersResponse.data)) {
        transfersData = transfersResponse.data;
      }
      // Success wrapper pattern
      else if (transfersResponse.success && Array.isArray(transfersResponse.data)) {
        transfersData = transfersResponse.data;
      }
      // Axios response structure
      else if (transfersResponse.data && Array.isArray(transfersResponse.data)) {
        transfersData = transfersResponse.data;
      }
      // Fallback: try to use whatever we got
      else if (Array.isArray(transfersResponse)) {
        transfersData = transfersResponse;
      }
      else {
        console.warn('⚠️ Unexpected transfers response structure:', transfersResponse);
        transfersData = [];
      }

      console.log('✅ Processed Transfers:', transfersData);
      setTransfers(transfersData);

      // Debug transfers for cross-department info
      transfersData.forEach((transfer, index) => {
        console.log(`Transfer ${index + 1}:`, {
          id: transfer.transferId,
          assetName: transfer.assetName,
          status: transfer.status,
          isCrossDepartment: transfer.isCrossDepartment,
          requiresAdminApproval: transfer.requiresAdminApproval,
          fromLocation: transfer.fromLocationName,
          toLocation: transfer.toLocationName
        });
      });

      // Handle assets response
      let assetsData = [];
      if (Array.isArray(assetsResponse)) {
        assetsData = assetsResponse;
      } else if (assetsResponse.data && Array.isArray(assetsResponse.data)) {
        assetsData = assetsResponse.data;
      } else if (assetsResponse.success && Array.isArray(assetsResponse.data)) {
        assetsData = assetsResponse.data;
      } else if (assetsResponse.data?.data && Array.isArray(assetsResponse.data.data)) {
        assetsData = assetsResponse.data.data;
      }
      setAssets(assetsData);

      // Handle locations response
      let locationsData = [];
      if (Array.isArray(locationsResponse)) {
        locationsData = locationsResponse;
      } else if (locationsResponse.data && Array.isArray(locationsResponse.data)) {
        locationsData = locationsResponse.data;
      } else if (locationsResponse.success && Array.isArray(locationsResponse.data)) {
        locationsData = locationsResponse.data;
      } else if (locationsResponse.data?.data && Array.isArray(locationsResponse.data.data)) {
        locationsData = locationsResponse.data.data;
      }
      setLocations(locationsData);

    } catch (err) {
      console.error('❌ Error fetching data:', err);
      const errorMsg = err.response?.data?.message || err.message || 'Failed to load data';
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setTransferForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAssetSelection = (e) => {
    const { value } = e.target;
    setTransferForm(prev => ({
      ...prev,
      assetId: value
    }));

    // Set current location when asset is selected
    const selectedAsset = assets.find(a => a.assetId === value);
    if (selectedAsset) {
      setCurrentAssetLocation(selectedAsset.locationName || 'Unknown location');
    } else {
      setCurrentAssetLocation('');
    }
  };

  const handleRequestTransfer = async (e) => {
    e.preventDefault();
    setProcessing(true);
    setError('');

    try {
      const selectedAsset = assets.find(a => a.assetId === transferForm.assetId);
      if (!selectedAsset) {
        throw new Error('Selected asset not found');
      }

      const transferData = {
        assetId: transferForm.assetId,
        toLocationId: parseInt(transferForm.toLocationId),
        description: transferForm.description,
        transferDate: transferForm.transferDate ? new Date(transferForm.transferDate).toISOString() : new Date().toISOString()
      };

      console.log('Requesting transfer with data:', transferData);
      const response = await assetService.requestTransfer(transferData);
      
      console.log('Full transfer response:', response);
      
      // IMPROVED: Better response handling
      if (response.data && response.data.success) {
        const transfer = response.data.data;
        
        if (transfer.status === 1 || transfer.status === 'Approved') {
          setSuccess('Transfer completed successfully! (Auto-approved)');
          toast.success('Transfer completed successfully! (Auto-approved)');
        } else {
          setSuccess('Transfer request submitted successfully!');
          toast.success('Transfer request submitted successfully!');
        }
        
        // Always refresh to get latest data
        await fetchData();
      } else {
        throw new Error(response.data?.message || 'Failed to create transfer request');
      }
      
      setShowRequestModal(false);
      setTransferForm({
        assetId: '',
        toLocationId: '',
        description: '',
        transferDate: new Date().toISOString().split('T')[0]
      });
      setCurrentAssetLocation('');

    } catch (err) {
      console.error('Transfer request error:', err);
      const errorMsg = err.response?.data?.message || err.message || 'Failed to request transfer';
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setProcessing(false);
    }
  };

  const handleApproveTransfer = async (transferId) => {
    setProcessing(true);
    setError('');

    try {
      console.log('✅ Approving transfer:', transferId);

      const response = await assetService.approveTransfer(transferId);
      
      console.log('🔍 Approve response:', response);

      if (response.data?.success === false) {
        throw new Error(response.data.message || 'Transfer already processed');
      }
      
      setSuccess('Transfer approved successfully!');
      toast.success('Transfer approved successfully!');
      setShowActionModal(false);
      
      // Refresh data
      await fetchData();

    } catch (err) {
      console.error('❌ Approval error:', err);
      const errorMsg = err.response?.data?.message || err.message || 'Failed to approve transfer';
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setProcessing(false);
    }
  };

  const handleRejectTransfer = async (transferId) => {
    setProcessing(true);
    setError('');

    try {
      if (!rejectionReason.trim()) {
        throw new Error('Rejection reason is required');
      }

      console.log('❌ Rejecting transfer:', transferId);

      const response = await assetService.rejectTransfer(transferId, rejectionReason);
      
      console.log('🔍 Reject response:', response);

      if (response.data?.success === false) {
        throw new Error(response.data.message || 'Transfer already processed');
      }
      
      setSuccess('Transfer rejected successfully!');
      toast.success('Transfer rejected successfully!');
      setShowActionModal(false);
      setRejectionReason('');
      
      // Refresh data
      await fetchData();

    } catch (err) {
      console.error('❌ Rejection error:', err);
      const errorMsg = err.response?.data?.message || err.message || 'Failed to reject transfer';
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setProcessing(false);
    }
  };

  const handleViewDetails = (transfer) => {
    setSelectedTransfer(transfer);
    setShowDetailsModal(true);
  };

  const handleShowActionModal = (transfer, action) => {
    setSelectedTransfer(transfer);
    setActionType(action);
    setShowActionModal(true);
    setError('');
  };

  // NEW: Check if transfer requires admin attention
  const requiresAdminAttention = (transfer) => {
    return (transfer.status === 0 || transfer.status === 'Pending') && 
           (transfer.isCrossDepartment || transfer.requiresAdminApproval);
  };

  // Count pending transfers that need admin attention
  const pendingAdminApprovalCount = transfers.filter(t => 
    requiresAdminAttention(t)
  ).length;

  // Helper function to get asset name from transfer
  const getAssetName = (transfer) => {
    return transfer.assetName || 'Unknown Asset';
  };

  // Helper function to get asset code from asset data
  const getAssetCodeFromAssets = (assetId) => {
    const asset = assets.find(a => a.assetId === assetId);
    return asset ? asset.assetCode : 'N/A';
  };

  // Helper function to get location name from transfer
  const getFromLocationName = (transfer) => {
    return transfer.fromLocationName || 'N/A';
  };

  const getToLocationName = (transfer) => {
    return transfer.toLocationName || 'N/A';
  };

  // Helper function to format status - handle both backend enum values and strings
  const getStatusDisplay = (status) => {
    if (typeof status === 'string') {
      return status;
    }
    
    // Handle numeric status from backend (0 = Pending, 1 = Approved, 2 = Rejected, 3 = Completed)
    switch (status) {
      case 0: return 'Pending';
      case 1: return 'Approved';
      case 2: return 'Rejected';
      case 3: return 'Completed';
      default: return `Unknown (${status})`;
    }
  };

  // Helper function to get status badge class
  const getStatusBadgeClass = (status) => {
    const statusValue = typeof status === 'string' ? status.toLowerCase() : status.toString();
    
    switch (statusValue) {
      case '0':
      case 'pending': return 'bg-yellow-100 text-yellow-800 border border-yellow-200';
      case '1':
      case 'approved': return 'bg-green-100 text-green-800 border border-green-200';
      case '2':
      case 'rejected': return 'bg-red-100 text-red-800 border border-red-200';
      case '3':
      case 'completed': return 'bg-blue-100 text-blue-800 border border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border border-gray-200';
    }
  };

  // Helper function to format date
  const formatDate = (dateString) => {
    if (!dateString || dateString === '0001-01-01T00:00:00') {
      return 'N/A';
    }
    try {
      const date = new Date(dateString);
      return isNaN(date.getTime()) ? 'N/A' : date.toLocaleDateString();
    } catch {
      return 'N/A';
    }
  };

  const filteredTransfers = transfers.filter(transfer => {
    // Search filter
    const matchesSearch = searchTerm === '' || 
      getAssetName(transfer).toLowerCase().includes(searchTerm.toLowerCase()) ||
      getAssetCodeFromAssets(transfer.assetId).toLowerCase().includes(searchTerm.toLowerCase()) ||
      transfer.requestedBy?.toLowerCase().includes(searchTerm.toLowerCase());

    // Status filter
    const matchesStatus = statusFilter === 'All' || 
      getStatusDisplay(transfer.status).toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  if (loading) return <LoadingSpinner />;

  return (
    <div className="container mx-auto px-4 py-4">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Asset Transfer Management</h1>
          <p className="text-gray-600">Manage and approve asset transfer requests</p>
        </div>
        <div className="flex items-center space-x-4">
          {pendingAdminApprovalCount > 0 && (
            <div className="bg-yellow-100 border border-yellow-300 rounded-full px-3 py-1">
              <span className="text-yellow-800 text-sm font-medium">
                {pendingAdminApprovalCount} pending approval
              </span>
            </div>
          )}
          <Button onClick={() => setShowRequestModal(true)}>
            Request Transfer
          </Button>
        </div>
      </div>

      {/* Status Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <div className="text-red-500 mr-3">❌</div>
            <div>
              <p className="text-red-800 font-medium">Error</p>
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          </div>
        </div>
      )}
      
      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <div className="text-green-500 mr-3">✅</div>
            <div>
              <p className="text-green-800 font-medium">Success</p>
              <p className="text-green-600 text-sm">{success}</p>
            </div>
          </div>
        </div>
      )}

      {/* Admin Alert for Pending Cross-Department Transfers */}
      {pendingAdminApprovalCount > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <div className="text-yellow-500 mr-3">⚠️</div>
            <div>
              <p className="text-yellow-800 font-medium">Attention Required</p>
              <p className="text-yellow-700 text-sm">
                You have {pendingAdminApprovalCount} cross-department transfer(s) waiting for your approval.
                These transfers will change asset ownership between departments.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Filters Section */}
      <div className="bg-white shadow-md rounded p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Filters</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Search"
            placeholder="Search by asset name, code, or requester"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          
          <Select
            label="Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'All', label: 'All Status' },
              { value: 'Pending', label: 'Pending' },
              { value: 'Approved', label: 'Approved' },
              { value: 'Rejected', label: 'Rejected' },
              { value: 'Completed', label: 'Completed' }
            ]}
          />
        </div>
      </div>

      {/* Results Count and Refresh */}
      <div className="mb-4 flex justify-between items-center">
        <p className="text-gray-600">
          Showing {filteredTransfers.length} of {transfers.length} transfer requests
        </p>
        <button
          onClick={fetchData}
          className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 transition-colors text-sm"
        >
          Refresh Data
        </button>
      </div>

      {/* Transfers Table */}
      <div className="bg-white shadow-md rounded overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Asset & Requester
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Transfer Details
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Dates
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredTransfers.map((transfer) => (
              <tr 
                key={transfer.transferId} 
                className={`hover:bg-gray-50 ${
                  requiresAdminAttention(transfer) ? 'bg-yellow-50 border-l-4 border-l-yellow-400' : ''
                }`}
              >
                <td className="px-6 py-4">
                  <div className="text-sm font-medium text-gray-900">
                    {getAssetName(transfer)}
                  </div>
                  <div className="text-sm text-gray-500">
                    {getAssetCodeFromAssets(transfer.assetId)}
                  </div>
                  <div className="text-sm text-gray-500">
                    By: {transfer.requestedBy || 'Unknown User'}
                  </div>
                  {transfer.isCrossDepartment && (
                    <div className="text-xs text-yellow-600 bg-yellow-100 px-2 py-1 rounded-full inline-block mt-1">
                      🔄 Cross-Department
                    </div>
                  )}
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm text-gray-900">
                    <strong>From:</strong> {getFromLocationName(transfer)}
                  </div>
                  <div className="text-sm text-gray-900">
                    <strong>To:</strong> {getToLocationName(transfer)}
                  </div>
                  {transfer.description && (
                    <div className="text-xs text-gray-500 mt-1 max-w-xs truncate">
                      {transfer.description}
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 text-sm text-gray-900">
                  <div>Requested: {formatDate(transfer.requestedDate)}</div>
                  <div>Transfer: {formatDate(transfer.transferDate)}</div>
                  {transfer.approvalDate && (
                    <div>Approved: {formatDate(transfer.approvalDate)}</div>
                  )}
                </td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(transfer.status)}`}>
                    {getStatusDisplay(transfer.status)}
                  </span>
                  {transfer.approvedBy && (
                    <div className="text-xs text-gray-500 mt-1">
                      By: {transfer.approvedBy}
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 text-sm font-medium space-x-2">
                  <button
                    onClick={() => handleViewDetails(transfer)}
                    className="text-indigo-600 hover:text-indigo-900"
                  >
                    View
                  </button>
                  {/* Only show Approve/Reject for pending transfers */}
                  {(transfer.status === 0 || transfer.status === 'Pending') && (
                    <>
                      <button
                        onClick={() => handleShowActionModal(transfer, 'approve')}
                        className="text-green-600 hover:text-green-900"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleShowActionModal(transfer, 'reject')}
                        className="text-red-600 hover:text-red-900"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredTransfers.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-400 text-6xl mb-4">📭</div>
            <p className="text-gray-500 text-lg">No transfer requests found</p>
            <p className="text-gray-400 mt-2">
              {transfers.length === 0 ? 'No transfer requests have been made yet' : 'No transfers match your search criteria'}
            </p>
          </div>
        )}
      </div>

      {/* Keep your existing modals - they should work fine */}
      {/* Request Transfer Modal */}
      <Modal
        isOpen={showRequestModal}
        onClose={() => {
          setShowRequestModal(false);
          setCurrentAssetLocation('');
        }}
        title="Request Asset Transfer"
        size="lg"
      >
        <form onSubmit={handleRequestTransfer} className="space-y-4">
          <Select
            label="Asset"
            name="assetId"
            value={transferForm.assetId}
            onChange={handleAssetSelection}
            required
            options={assets.map(asset => ({
              value: asset.assetId,
              label: `${asset.assetName} (${asset.assetCode})`
            }))}
            placeholder="Select an asset"
          />

          {currentAssetLocation && (
            <div className="bg-blue-50 border border-blue-200 p-3 rounded">
              <p className="text-sm text-blue-800">
                <strong>Current Location:</strong> {currentAssetLocation}
              </p>
              <p className="text-xs text-blue-600 mt-1">
                The asset will be transferred from this location automatically.
              </p>
            </div>
          )}

          <Select
            label="To Location"
            name="toLocationId"
            value={transferForm.toLocationId}
            onChange={handleInputChange}
            required
            options={locations.map(location => ({
              value: location.locationId || location.id,
              label: location.locationName || location.name
            }))}
            placeholder="Select destination location"
          />

          <Input
            label="Transfer Date"
            name="transferDate"
            type="date"
            value={transferForm.transferDate}
            onChange={handleInputChange}
            required
          />

          <Input
            label="Description"
            name="description"
            value={transferForm.description}
            onChange={handleInputChange}
            multiline
            rows={3}
            placeholder="Enter reason for transfer"
            required
          />

          <div className="flex justify-end space-x-4 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowRequestModal(false);
                setCurrentAssetLocation('');
              }}
              disabled={processing}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={processing}
            >
              {processing ? 'Submitting...' : 'Request Transfer'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Transfer Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title="Transfer Request Details"
        size="lg"
      >
        {selectedTransfer && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold">Asset:</h4>
              <p className="mb-2">{getAssetName(selectedTransfer)}</p>
              <p className="text-sm text-gray-600">{getAssetCodeFromAssets(selectedTransfer.assetId)}</p>
            </div>
            <div>
              <h4 className="font-semibold">From Location:</h4>
              <p className="mb-2">{getFromLocationName(selectedTransfer)}</p>
            </div>
            <div>
              <h4 className="font-semibold">To Location:</h4>
              <p className="mb-2">{getToLocationName(selectedTransfer)}</p>
            </div>
            <div>
              <h4 className="font-semibold">Requested By:</h4>
              <p className="mb-2">{selectedTransfer.requestedBy || 'N/A'}</p>
            </div>
            <div>
              <h4 className="font-semibold">Request Date:</h4>
              <p className="mb-2">{formatDate(selectedTransfer.requestedDate)}</p>
            </div>
            <div>
              <h4 className="font-semibold">Transfer Date:</h4>
              <p className="mb-2">{formatDate(selectedTransfer.transferDate)}</p>
            </div>
            <div>
              <h4 className="font-semibold">Status:</h4>
              <p className="mb-2">
                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(selectedTransfer.status)}`}>
                  {getStatusDisplay(selectedTransfer.status)}
                </span>
              </p>
            </div>
            {selectedTransfer.isCrossDepartment && (
              <div className="col-span-2">
                <h4 className="font-semibold text-yellow-700">Transfer Type:</h4>
                <p className="mb-2 text-yellow-600 bg-yellow-50 p-2 rounded">
                  🔄 Cross-Department Transfer (Changes asset ownership)
                </p>
              </div>
            )}
            {selectedTransfer.approvedBy && (
              <div>
                <h4 className="font-semibold">Approved By:</h4>
                <p className="mb-2">{selectedTransfer.approvedBy}</p>
              </div>
            )}
            {selectedTransfer.approvalDate && (
              <div>
                <h4 className="font-semibold">Approval Date:</h4>
                <p className="mb-2">{formatDate(selectedTransfer.approvalDate)}</p>
              </div>
            )}
            <div className="col-span-2">
              <h4 className="font-semibold">Description:</h4>
              <p className="mb-2">{selectedTransfer.description || 'No description provided'}</p>
            </div>
            {selectedTransfer.rejectionReason && (
              <div className="col-span-2">
                <h4 className="font-semibold">Rejection Reason:</h4>
                <p className="mb-2 text-red-600">{selectedTransfer.rejectionReason}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Approve/Reject Modal */}
      <Modal
        isOpen={showActionModal}
        onClose={() => {
          setShowActionModal(false);
          setRejectionReason('');
        }}
        title={`${actionType === 'approve' ? 'Approve' : 'Reject'} Transfer Request`}
      >
        {selectedTransfer && (
          <div className="space-y-4">
            {selectedTransfer.isCrossDepartment && actionType === 'approve' && (
              <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-md">
                <p className="text-yellow-800 text-sm">
                  <strong>⚠️ Cross-Department Transfer:</strong> Approving this transfer will change the asset's 
                  department ownership from the current department to the destination department.
                </p>
              </div>
            )}

            <p>
              Are you sure you want to {actionType} the transfer request for{' '}
              <strong>{getAssetName(selectedTransfer)}</strong> from{' '}
              <strong>{getFromLocationName(selectedTransfer)}</strong> to{' '}
              <strong>{getToLocationName(selectedTransfer)}</strong>?
            </p>

            {actionType === 'reject' && (
              <Input
                label="Rejection Reason"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                multiline
                rows={3}
                placeholder="Enter reason for rejection"
                required
              />
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 p-3 rounded-md">
                <p className="text-red-600 text-sm">{error}</p>
              </div>
            )}

            <div className="flex justify-end space-x-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowActionModal(false);
                  setRejectionReason('');
                  setError('');
                }}
                disabled={processing}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant={actionType === 'approve' ? 'primary' : 'danger'}
                onClick={() => {
                  if (actionType === 'approve') {
                    handleApproveTransfer(selectedTransfer.transferId);
                  } else if (actionType === 'reject') {
                    if (!rejectionReason.trim()) {
                      setError('Please provide a rejection reason');
                      return;
                    }
                    handleRejectTransfer(selectedTransfer.transferId);
                  }
                }}
                disabled={processing || (actionType === 'reject' && !rejectionReason.trim())}
              >
                {processing ? 'Processing...' : actionType === 'approve' ? 'Approve' : 'Reject'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AssetTransfer;
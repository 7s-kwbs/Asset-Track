// src/pages/admin/AssetDisposal.jsx
import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { assetService } from '../../services/assetService';

const AssetDisposal = () => {
  const { user } = useContext(AuthContext);
  const [disposals, setDisposals] = useState([]);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showActionModal, setShowActionModal] = useState(false);
  const [selectedDisposal, setSelectedDisposal] = useState(null);
  const [actionType, setActionType] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  // Disposal request form state
  const [disposalForm, setDisposalForm] = useState({
    assetId: '',
    reason: '',
    disposalMethod: '',
    disposalValue: '',
    disposalDate: new Date().toISOString().split('T')[0]
  });

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Disposal methods options
  const disposalMethods = [
    'Sale',
    'Donation',
    'Recycling',
    'Destruction',
    'Auction',
    'Trade-in',
    'Scrapped',
    'Other'
  ];

  useEffect(() => {
    fetchData();
  }, []);

  // Helper function to format asset code to three digits
  const formatAssetCode = (code) => {
    if (!code) return 'N/A';
    
    // If it's already a string with letters and numbers
    if (typeof code === 'string') {
      // Handle formats like "CH-13" -> "CH-013"
      const match = code.match(/([A-Za-z]+)-?(\d+)/);
      if (match) {
        const prefix = match[1];
        const number = match[2].padStart(3, '0');
        return `${prefix}-${number}`;
      }
      
      // If it's just a number, pad it
      if (/^\d+$/.test(code)) {
        return code.padStart(3, '0');
      }
    }
    
    // If it's a number, pad it to three digits
    if (typeof code === 'number') {
      return code.toString().padStart(3, '0');
    }
    
    return code;
  };

  // Helper function to get consistent asset name
  const getAssetName = (asset) => {
    return asset.assetName || asset.name || 'Unknown Asset';
  };

  // Helper function to get consistent asset code
  const getAssetCode = (asset) => {
    const code = asset.assetCode || asset.code || asset.assetId;
    return formatAssetCode(code);
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [disposalsResponse, assetsResponse] = await Promise.all([
        assetService.getDisposals(),
        assetService.getAssets()
      ]);

      console.log('Disposals API response:', disposalsResponse);
      console.log('Assets API response:', assetsResponse);

      // Handle disposals response
      let disposalsData = [];
      if (Array.isArray(disposalsResponse.data)) {
        disposalsData = disposalsResponse.data;
      } else if (disposalsResponse.data && Array.isArray(disposalsResponse.data.disposals)) {
        disposalsData = disposalsResponse.data.disposals;
      } else if (disposalsResponse.data && Array.isArray(disposalsResponse.data.items)) {
        disposalsData = disposalsResponse.data.items;
      } else if (disposalsResponse.data && Array.isArray(disposalsResponse.data.data)) {
        disposalsData = disposalsResponse.data.data;
      }
      
      // Convert status numbers to text
      const disposalsWithStatus = disposalsData.map(disposal => ({
        ...disposal,
        statusText: disposal.status === 1 ? 'Approved' : disposal.status === 2 ? 'Rejected' : 'Pending'
      }));
      
      setDisposals(disposalsWithStatus);

      // Handle assets response - ensure we have proper IDs
      let assetsData = [];
      if (Array.isArray(assetsResponse.data)) {
        assetsData = assetsResponse.data;
      } else if (assetsResponse.data && Array.isArray(assetsResponse.data.assets)) {
        assetsData = assetsResponse.data.assets;
      } else if (assetsResponse.data && Array.isArray(assetsResponse.data.items)) {
        assetsData = assetsResponse.data.items;
      } else if (assetsResponse.data && Array.isArray(assetsResponse.data.data)) {
        assetsData = assetsResponse.data.data;
      }

      // Normalize assets data to ensure we have proper IDs
      const normalizedAssets = assetsData.map(asset => ({
        ...asset,
        // Ensure we have a proper ID field
        id: asset.id || asset.assetId || asset.key,
        // Ensure we have consistent name and code fields
        displayName: getAssetName(asset),
        displayCode: getAssetCode(asset)
      }));

      setAssets(normalizedAssets);

      // Debug: log available assets with their IDs
      console.log('Available assets with IDs:', normalizedAssets.map(asset => ({
        id: asset.id,
        name: asset.displayName,
        code: asset.displayCode,
        rawData: asset
      })));

    } catch (err) {
      setError('Failed to load data');
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setDisposalForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleRequestDisposal = async (e) => {
    e.preventDefault();
    setProcessing(true);
    setError('');

    try {
      console.log('Current disposal form assetId:', disposalForm.assetId);
      console.log('Available assets:', assets);

      // Find the selected asset to get its GUID
      const selectedAsset = assets.find(asset => asset.id === disposalForm.assetId);

      console.log('Selected asset:', selectedAsset);

      if (!selectedAsset) {
        setError('Selected asset not found. Please select a valid asset.');
        setProcessing(false);
        return;
      }

      // Prepare the data with the actual asset GUID
      const disposalData = {
        assetId: selectedAsset.id,  // Use the actual GUID
        reason: disposalForm.reason,
        disposalMethod: disposalForm.disposalMethod,
        disposalValue: parseFloat(disposalForm.disposalValue) || 0,
        disposalDate: disposalForm.disposalDate
      };

      console.log('Requesting disposal with data:', disposalData);
      await assetService.requestDisposal(disposalData);
      setSuccess('Disposal request submitted successfully!');
      setShowRequestModal(false);
      
      // Reset form
      setDisposalForm({
        assetId: '',
        reason: '',
        disposalMethod: '',
        disposalValue: '',
        disposalDate: new Date().toISOString().split('T')[0]
      });

      // Refresh data
      await fetchData();

      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to request disposal');
      console.error('Disposal request error:', err);
    } finally {
      setProcessing(false);
    }
  };

  const handleApproveDisposal = async (disposalId) => {
    setProcessing(true);
    setError('');

    try {
      await assetService.approveDisposal(disposalId);
      setSuccess('Disposal approved successfully!');
      setShowActionModal(false);
      
      // Refresh data
      await fetchData();

      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to approve disposal');
      console.error('Approval error:', err);
    } finally {
      setProcessing(false);
    }
  };

  const handleRejectDisposal = async (disposalId) => {
    setProcessing(true);
    setError('');

    try {
      await assetService.rejectDisposal(disposalId, { rejectionReason });
      setSuccess('Disposal rejected successfully!');
      setShowActionModal(false);
      setRejectionReason('');
      
      // Refresh data
      await fetchData();

      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reject disposal');
      console.error('Rejection error:', err);
    } finally {
      setProcessing(false);
    }
  };

  const handleViewDetails = (disposal) => {
    setSelectedDisposal(disposal);
    setShowDetailsModal(true);
  };

  const handleShowActionModal = (disposal, action) => {
    setSelectedDisposal(disposal);
    setActionType(action);
    setShowActionModal(true);
  };

  // Helper function to get asset name from disposal
  const getDisposalAssetName = (disposal) => {
    return disposal.assetName || 'Unknown Asset';
  };

  // Helper function to get asset code from disposal
  const getDisposalAssetCode = (disposal) => {
    return formatAssetCode(disposal.assetCode) || 'N/A';
  };

  // Helper function to get status text with proper styling
  const getStatusBadge = (disposal) => {
    const status = disposal.status;
    const statusText = disposal.statusText || (status === 1 ? 'Approved' : status === 2 ? 'Rejected' : 'Pending');
    
    let badgeClass = '';
    if (status === 1) {
      badgeClass = 'bg-green-100 text-green-800';
    } else if (status === 2) {
      badgeClass = 'bg-red-100 text-red-800';
    } else {
      badgeClass = 'bg-yellow-100 text-yellow-800';
    }
    
    return (
      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${badgeClass}`}>
        {statusText}
      </span>
    );
  };

  const filteredDisposals = disposals.filter(disposal => {
    // Search filter
    const matchesSearch = searchTerm === '' || 
      getDisposalAssetName(disposal).toLowerCase().includes(searchTerm.toLowerCase()) ||
      getDisposalAssetCode(disposal).toLowerCase().includes(searchTerm.toLowerCase()) ||
      disposal.reason?.toLowerCase().includes(searchTerm.toLowerCase());

    // Status filter - convert numeric status to text for filtering
    const statusText = disposal.status === 1 ? 'Approved' : disposal.status === 2 ? 'Rejected' : 'Pending';
    const matchesStatus = statusFilter === 'All' || statusText === statusFilter;

    return matchesSearch && matchesStatus;
  });

  if (loading) return <LoadingSpinner />;

  return (
    <div className="container mx-auto px-4 py-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Asset Disposal Management</h1>
        <Button onClick={() => setShowRequestModal(true)}>
          Request Disposal
        </Button>
      </div>

      {/* Status Messages */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}
      
      {success && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
          {success}
        </div>
      )}

      {/* Filters Section */}
      <div className="bg-white shadow-md rounded p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Filters</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Search"
            placeholder="Search by asset name, code, or reason"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          
          <Select
            label="Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'All', label: 'All' },
              { value: 'Pending', label: 'Pending' },
              { value: 'Approved', label: 'Approved' },
              { value: 'Rejected', label: 'Rejected' }
            ]}
          />
        </div>
      </div>

      {/* Results Count */}
      <div className="mb-4">
        <p className="text-gray-600">
          Showing {filteredDisposals.length} of {disposals.length} disposal requests
        </p>
      </div>

      {/* Disposals Table */}
      <div className="bg-white shadow-md rounded overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Asset
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Reason
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Method
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Value
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Request Date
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
            {filteredDisposals.map((disposal) => (
              <tr key={disposal.disposalId} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">
                    {getDisposalAssetName(disposal)}
                  </div>
                  <div className="text-sm text-gray-500">
                    {getDisposalAssetCode(disposal)}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {disposal.reason ? disposal.reason.substring(0, 50) + (disposal.reason.length > 50 ? '...' : '') : 'N/A'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {disposal.disposalMethod || 'N/A'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {disposal.disposalValue ? `$${disposal.disposalValue}` : 'N/A'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {disposal.requestedDate ? new Date(disposal.requestedDate).toLocaleDateString() : 'N/A'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {getStatusBadge(disposal)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                  <button
                    onClick={() => handleViewDetails(disposal)}
                    className="text-indigo-600 hover:text-indigo-900"
                  >
                    View
                  </button>
                  {disposal.status !== 1 && disposal.status !== 2 && user.role === 'Admin' && (
                    <>
                      <button
                        onClick={() => handleShowActionModal(disposal, 'approve')}
                        className="text-green-600 hover:text-green-900"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleShowActionModal(disposal, 'reject')}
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

        {filteredDisposals.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No disposal requests found</p>
            <p className="text-gray-400 mt-2">
              {disposals.length === 0 ? 'No disposal requests have been made yet' : 'No disposals match your search criteria'}
            </p>
          </div>
        )}
      </div>

      {/* Request Disposal Modal */}
      <Modal
        isOpen={showRequestModal}
        onClose={() => setShowRequestModal(false)}
        title="Request Asset Disposal"
        size="lg"
      >
        <form onSubmit={handleRequestDisposal} className="space-y-4">
          <Select
            label="Asset"
            name="assetId"
            value={disposalForm.assetId}
            onChange={handleInputChange}
            required
            options={assets.map(asset => ({
              value: asset.id,  // Store the GUID as value
              label: `${asset.displayName} (${asset.displayCode})`  // Use formatted display
            }))}
            placeholder="Select an asset for disposal"
          />

          <Select
            label="Disposal Method"
            name="disposalMethod"
            value={disposalForm.disposalMethod}
            onChange={handleInputChange}
            required
            options={disposalMethods.map(method => ({
              value: method,
              label: method
            }))}
            placeholder="Select disposal method"
          />

          <Input
            label="Disposal Value"
            name="disposalValue"
            type="number"
            step="0.01"
            value={disposalForm.disposalValue}
            onChange={handleInputChange}
            placeholder="Enter disposal value"
          />

          <Input
            label="Disposal Date"
            name="disposalDate"
            type="date"
            value={disposalForm.disposalDate}
            onChange={handleInputChange}
            required
          />

          <Input
            label="Reason for Disposal"
            name="reason"
            value={disposalForm.reason}
            onChange={handleInputChange}
            multiline
            rows={3}
            placeholder="Enter reason for disposal"
            required
          />

          <div className="flex justify-end space-x-4 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowRequestModal(false)}
              disabled={processing}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={processing}
            >
              {processing ? 'Submitting...' : 'Request Disposal'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Disposal Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title="Disposal Request Details"
        size="lg"
      >
        {selectedDisposal && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold">Asset:</h4>
              <p className="mb-2">{getDisposalAssetName(selectedDisposal)}</p>
              <p className="text-sm text-gray-600">{getDisposalAssetCode(selectedDisposal)}</p>
            </div>
            <div>
              <h4 className="font-semibold">Disposal Method:</h4>
              <p className="mb-2">{selectedDisposal.disposalMethod || 'N/A'}</p>
            </div>
            <div>
              <h4 className="font-semibold">Disposal Value:</h4>
              <p className="mb-2">{selectedDisposal.disposalValue ? `$${selectedDisposal.disposalValue}` : 'N/A'}</p>
            </div>
            <div>
              <h4 className="font-semibold">Disposal Date:</h4>
              <p className="mb-2">
                {selectedDisposal.disposalDate ? 
                  new Date(selectedDisposal.disposalDate).toLocaleDateString() : 'N/A'
                }
              </p>
            </div>
            <div>
              <h4 className="font-semibold">Requested Date:</h4>
              <p className="mb-2">
                {selectedDisposal.requestedDate ? 
                  new Date(selectedDisposal.requestedDate).toLocaleDateString() : 'N/A'
                }
              </p>
            </div>
            <div>
              <h4 className="font-semibold">Status:</h4>
              <p className="mb-2">
                {getStatusBadge(selectedDisposal)}
              </p>
            </div>
            {selectedDisposal.approvalDate && (
              <div>
                <h4 className="font-semibold">Approval Date:</h4>
                <p className="mb-2">
                  {new Date(selectedDisposal.approvalDate).toLocaleDateString()}
                </p>
              </div>
            )}
            {selectedDisposal.approvedBy && (
              <div>
                <h4 className="font-semibold">Approved By:</h4>
                <p className="mb-2">{selectedDisposal.approvedBy}</p>
              </div>
            )}
            <div className="col-span-2">
              <h4 className="font-semibold">Reason:</h4>
              <p className="mb-2">{selectedDisposal.reason || 'No reason provided'}</p>
            </div>
            {selectedDisposal.rejectionReason && (
              <div className="col-span-2">
                <h4 className="font-semibold">Rejection Reason:</h4>
                <p className="mb-2 text-red-600">{selectedDisposal.rejectionReason}</p>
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
        title={`${actionType === 'approve' ? 'Approve' : 'Reject'} Disposal Request`}
      >
        {selectedDisposal && (
          <div className="space-y-4">
            <p>
              Are you sure you want to {actionType} the disposal request for{' '}
              <strong>{getDisposalAssetName(selectedDisposal)}</strong>?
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

            <div className="flex justify-end space-x-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowActionModal(false);
                  setRejectionReason('');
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
                    handleApproveDisposal(selectedDisposal.disposalId);
                  } else if (actionType === 'reject' && rejectionReason.trim()) {
                    handleRejectDisposal(selectedDisposal.disposalId);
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

export default AssetDisposal;
// src/pages/staff/StaffAssetDisposal.jsx
import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import { assetService } from '../../services/assetService';

const StaffAssetDisposal = () => {
  const { user } = useContext(AuthContext);
  const [formData, setFormData] = useState({
    assetId: '',
    reason: '',
    disposalMethod: '',
    disposalValue: '',
    disposalDate: new Date().toISOString().split('T')[0]
  });
  const [assets, setAssets] = useState([]);
  const [myDisposalRequests, setMyDisposalRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiErrors, setApiErrors] = useState({
    assets: false,
    disposals: false
  });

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

  // Fetch assets and my disposal requests
  const fetchData = async () => {
    if (!user?.userId) {
      console.error('User not authenticated');
      return;
    }

    try {
      setLoading(true);
      setApiErrors({ assets: false, disposals: false });

      console.log("Current user for disposal:", user);
      
      // Fetch assets using service
      try {
        const assetsResponse = await assetService.getMyAssets();
        console.log("My assets API response:", assetsResponse);
        
        // Handle the response structure properly
        if (assetsResponse.data && assetsResponse.data.success && Array.isArray(assetsResponse.data.data)) {
          console.log("My assets for disposal:", assetsResponse.data.data);
          setAssets(assetsResponse.data.data);
        } else if (Array.isArray(assetsResponse.data)) {
          console.log("My assets for disposal (direct array):", assetsResponse.data);
          setAssets(assetsResponse.data);
        } else {
          console.error('Unexpected assets response structure:', assetsResponse);
          setApiErrors(prev => ({ ...prev, assets: true }));
          toast.error('Failed to load assets data');
        }
      } catch (assetsError) {
        console.error('Error fetching assets for disposal:', assetsError);
        setApiErrors(prev => ({ ...prev, assets: true }));
        toast.error('Failed to load assets');
      }

      // Fetch disposal requests - FIXED filtering
      try {
        const disposalsResponse = await assetService.getDisposals();
        console.log("All disposals API response:", disposalsResponse);
        
        let allDisposals = [];
        
        // Handle different response structures
        if (Array.isArray(disposalsResponse.data)) {
          allDisposals = disposalsResponse.data;
        } else if (disposalsResponse.data && Array.isArray(disposalsResponse.data.disposals)) {
          allDisposals = disposalsResponse.data.disposals;
        } else if (disposalsResponse.data && Array.isArray(disposalsResponse.data.items)) {
          allDisposals = disposalsResponse.data.items;
        } else if (disposalsResponse.data?.success && Array.isArray(disposalsResponse.data.data)) {
          allDisposals = disposalsResponse.data.data;
        }
        
        console.log("All disposals processed:", allDisposals);
        
        // Filter by current user - IMPROVED filtering logic
        const myRequests = allDisposals.filter(disposal => {
          // Check multiple possible fields for user identification
          const isMyDisposal = 
            (disposal.requestedBy && disposal.requestedBy.toLowerCase() === user.username?.toLowerCase()) ||
            (disposal.requestedById && disposal.requestedById === user.userId) ||
            (disposal.userId && disposal.userId === user.userId) ||
            (disposal.requestedByEmail && disposal.requestedByEmail.toLowerCase() === user.username?.toLowerCase());
          
          console.log(`Disposal ${disposal.disposalId}:`, {
            requestedBy: disposal.requestedBy,
            requestedById: disposal.requestedById,
            userId: disposal.userId,
            requestedByEmail: disposal.requestedByEmail,
            myUsername: user.username,
            myUserId: user.userId,
            isMyDisposal: isMyDisposal
          });
          
          return isMyDisposal;
        });
        
        console.log("My disposal requests after filtering:", myRequests);
        
        // Sort by date (newest first)
        myRequests.sort((a, b) => {
          const dateA = new Date(a.requestedDate || a.createdDate || a.disposalDate);
          const dateB = new Date(b.requestedDate || b.createdDate || b.disposalDate);
          return dateB - dateA;
        });
        
        setMyDisposalRequests(myRequests);
      } catch (disposalsError) {
        console.error('Error fetching disposal requests:', disposalsError);
        setApiErrors(prev => ({ ...prev, disposals: true }));
        toast.error('Failed to load disposal history');
      }

    } catch (error) {
      toast.error('Error loading data');
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleDisposalRequest = async (e) => {
    e.preventDefault();
    
    if (!formData.assetId || !formData.reason || !formData.disposalMethod) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (!user?.userId) {
      toast.error('User not authenticated');
      return;
    }

    setSubmitting(true);

    try {
      // Find the selected asset
      const selectedAsset = assets.find(asset => asset.assetId === formData.assetId);
      if (!selectedAsset) {
        throw new Error('Selected asset not found');
      }

      // Verify the asset belongs to the current user
      const isMyAsset = selectedAsset.requestedBy && 
                       selectedAsset.requestedBy.toLowerCase() === user.username.toLowerCase();
      
      if (!isMyAsset) {
        throw new Error('This asset is not assigned to you. You can only request disposal for assets assigned to you.');
      }

      // Create the disposal request using service
      const disposalData = {
        assetId: formData.assetId,
        reason: formData.reason,
        disposalMethod: formData.disposalMethod,
        disposalValue: formData.disposalValue ? parseFloat(formData.disposalValue) : 0,
        disposalDate: formData.disposalDate ? new Date(formData.disposalDate).toISOString() : new Date().toISOString()
      };

      console.log('Submitting disposal request:', disposalData);

      const response = await assetService.requestDisposal(disposalData);
      console.log('Disposal request response:', response);

      // Handle response properly
      if (response.data?.success) {
        toast.success('Disposal request submitted for approval!');
        setFormData({
          assetId: '',
          reason: '',
          disposalMethod: '',
          disposalValue: '',
          disposalDate: new Date().toISOString().split('T')[0]
        });
        fetchData(); // Refresh data
      } else {
        throw new Error(response.data?.message || 'Failed to create disposal request');
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Error creating disposal request';
      toast.error(errorMessage);
      console.error('Error creating disposal request:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelRequest = async (disposalId) => {
    if (!window.confirm('Are you sure you want to cancel this disposal request?')) {
      return;
    }

    try {
      // Try different cancel endpoints - adjust based on your API
      let response;
      const token = localStorage.getItem('token');
      
      try {
        // First try the cancel endpoint with PUT
        response = await fetch(`https://localhost:7027/api/AssetDisposal/${disposalId}/cancel`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
      } catch (firstError) {
        console.log('First cancel endpoint failed, trying alternative...');
        // Fallback to alternative endpoint
        response = await fetch(`https://localhost:7027/api/AssetDisposal/cancel/${disposalId}`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
      }

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to cancel disposal request: ${response.status} ${errorText}`);
      }

      const data = await response.json();
      
      if (data.success) {
        toast.success('Disposal request cancelled successfully!');
        fetchData();
      } else {
        throw new Error(data.message || 'Failed to cancel disposal request');
      }
    } catch (error) {
      toast.error(error.message || 'Error cancelling disposal request');
      console.error('Error cancelling disposal request:', error);
    }
  };

  // Helper function to get status display
  const getStatusDisplay = (status) => {
    if (typeof status === 'string') {
      return status;
    }
    
    // Handle numeric status from backend (0 = Pending, 1 = Approved, 2 = Rejected)
    switch (status) {
      case 0: return 'Pending';
      case 1: return 'Approved';
      case 2: return 'Rejected';
      default: return `Unknown (${status})`;
    }
  };

  // Helper function to get status badge class
  const getStatusBadgeClass = (status) => {
    const statusValue = typeof status === 'string' ? status.toLowerCase() : status.toString();
    
    switch (statusValue) {
      case '0':
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case '1':
      case 'approved': return 'bg-green-100 text-green-800';
      case '2':
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'cancelled': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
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

  if (loading) {
    return (
      <div className="p-6 bg-gray-50 min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600 text-center">Loading...</p>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Asset Disposal Requests</h1>
      
      {/* API Error Messages */}
      {apiErrors.assets && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-4">
          <div className="flex items-center">
            <div className="text-red-500 mr-2">⚠️</div>
            <div>
              <p className="text-red-800 font-medium">Cannot load assets</p>
              <p className="text-red-600 text-sm">There's a server error preventing asset loading. Please try again later.</p>
            </div>
          </div>
        </div>
      )}
      
      {apiErrors.disposals && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-4">
          <div className="flex items-center">
            <div className="text-yellow-500 mr-2">⚠️</div>
            <div>
              <p className="text-yellow-800 font-medium">Cannot load disposal history</p>
              <p className="text-yellow-600 text-sm">Your previous disposal requests cannot be loaded.</p>
            </div>
          </div>
        </div>
      )}
      
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Disposal Form and Tables */}
        <div className="lg:col-span-3">
          {/* Disposal Request Form */}
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Request Asset Disposal</h2>
            <p className="text-sm text-gray-600 mb-6">
              Submit a disposal request for your assets. Requests require approval from department head or admin.
            </p>
            
            <form onSubmit={handleDisposalRequest} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Select Asset *</label>
                  <select
                    name="assetId"
                    value={formData.assetId}
                    onChange={handleInputChange}
                    required
                    disabled={apiErrors.assets || assets.length === 0}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50"
                  >
                    <option value="">Select Your Asset</option>
                    {assets.map(asset => (
                      <option key={asset.assetId} value={asset.assetId}>
                        {asset.assetName} - {asset.assetCode || asset.formattedAssetCode}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    {apiErrors.assets ? 'Assets unavailable' : `${assets.length} assets available for disposal`}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Disposal Method *</label>
                  <select
                    name="disposalMethod"
                    value={formData.disposalMethod}
                    onChange={handleInputChange}
                    required
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Select Disposal Method</option>
                    {disposalMethods.map(method => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Disposal Value ($)</label>
                  <input
                    type="number"
                    name="disposalValue"
                    value={formData.disposalValue}
                    onChange={handleInputChange}
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">Optional - estimated value if sold</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Proposed Disposal Date</label>
                  <input
                    type="date"
                    name="disposalDate"
                    value={formData.disposalDate}
                    onChange={handleInputChange}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason for Disposal *</label>
                <textarea
                  name="reason"
                  value={formData.reason}
                  onChange={handleInputChange}
                  required
                  rows={4}
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Explain why this asset should be disposed, its current condition, and any other relevant details..."
                />
              </div>
              
              <button
                type="submit"
                disabled={submitting || assets.length === 0 || apiErrors.assets}
                className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Disposal Request'}
              </button>
              
              {(assets.length === 0 && !apiErrors.assets) && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                  <p className="text-sm text-yellow-800">
                    <strong>No assets available for disposal.</strong> You need to have assets assigned to you to request disposal.
                  </p>
                  <p className="text-xs text-yellow-600 mt-1">
                    Check the "My Assets" page to see if you have any assets, or contact your administrator.
                  </p>
                </div>
              )}
            </form>
          </div>

          {/* My Disposal Requests */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">My Disposal Requests</h2>
            
            {apiErrors.disposals ? (
              <div className="text-center py-8">
                <div className="text-yellow-400 text-6xl mb-4">⚠️</div>
                <p className="text-gray-500">Unable to load disposal requests</p>
                <p className="text-sm text-gray-400 mt-1">There's a server error preventing disposal history loading</p>
              </div>
            ) : myDisposalRequests.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Asset</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Method</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Value</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Request Date</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {myDisposalRequests.map(disposal => (
                      <tr key={disposal.disposalId} className="hover:bg-gray-50">
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            {disposal.assetName || 'Unknown Asset'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {disposal.assetCode || disposal.formattedAssetCode || 'N/A'}
                          </div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                          {disposal.disposalMethod || 'N/A'}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                          {disposal.disposalValue ? `$${disposal.disposalValue}` : 'N/A'}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs rounded-full ${getStatusBadgeClass(disposal.status)}`}>
                            {getStatusDisplay(disposal.status)}
                          </span>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatDate(disposal.requestedDate)}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-sm font-medium">
                          {(disposal.status === 0 || disposal.status === 'Pending') && (
                            <button
                              onClick={() => handleCancelRequest(disposal.disposalId)}
                              className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700"
                            >
                              Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="text-gray-400 text-6xl mb-4">📋</div>
                <p className="text-gray-500">No disposal requests yet</p>
                <p className="text-sm text-gray-400 mt-1">Your disposal requests will appear here</p>
              </div>
            )}
          </div>
        </div>

        {/* Disposal Guidelines Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow-md p-6 sticky top-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Disposal Guidelines</h2>
            <div className="space-y-3">
              <div className="flex items-start">
                <span className="text-blue-500 mr-2">ℹ️</span>
                <span className="text-sm text-gray-600">You can only request disposal for assets assigned to you</span>
              </div>
              <div className="flex items-start">
                <span className="text-blue-500 mr-2">ℹ️</span>
                <span className="text-sm text-gray-600">All disposal requests require approval from department head/admin</span>
              </div>
              <div className="flex items-start">
                <span className="text-blue-500 mr-2">ℹ️</span>
                <span className="text-sm text-gray-600">Provide detailed reason explaining why disposal is necessary</span>
              </div>
              <div className="flex items-start">
                <span className="text-blue-500 mr-2">ℹ️</span>
                <span className="text-sm text-gray-600">Include asset condition and any issues in the reason</span>
              </div>
              <div className="flex items-start">
                <span className="text-blue-500 mr-2">ℹ️</span>
                <span className="text-sm text-gray-600">You can cancel pending requests anytime</span>
              </div>
              <div className="flex items-start">
                <span className="text-blue-500 mr-2">ℹ️</span>
                <span className="text-sm text-gray-600">Check the status of your requests below</span>
              </div>
            </div>

            {/* Disposal Methods Info */}
            <div className="mt-6 pt-4 border-t border-gray-200">
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Disposal Methods:</h3>
              <ul className="text-xs text-gray-600 space-y-1">
                <li>• <strong>Sale:</strong> Sell to third party</li>
                <li>• <strong>Donation:</strong> Donate to charity</li>
                <li>• <strong>Recycling:</strong> Environmentally responsible disposal</li>
                <li>• <strong>Destruction:</strong> Secure destruction of sensitive assets</li>
                <li>• <strong>Auction:</strong> Public or private auction</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StaffAssetDisposal;
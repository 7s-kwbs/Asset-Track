// src/pages/staff/StaffAssetTransfer.jsx
import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import { assetService } from '../../services/assetService';

const StaffAssetTransfer = () => {
  const { user } = useContext(AuthContext);
  const [formData, setFormData] = useState({
    assetId: '',
    toLocationId: '',
    description: '',
    transferDate: new Date().toISOString().split('T')[0]
  });
  const [assets, setAssets] = useState([]);
  const [locations, setLocations] = useState([]);
  const [myTransferRequests, setMyTransferRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [currentLocation, setCurrentLocation] = useState('');
  const [apiErrors, setApiErrors] = useState({
    assets: false,
    locations: false,
    transfers: false
  });

  // Fetch assets, locations, and my transfer requests
  const fetchData = async () => {
    if (!user?.userId) {
      console.error('User not authenticated');
      return;
    }

    try {
      setLoading(true);
      setApiErrors({ assets: false, locations: false, transfers: false });

      console.log("Current user for transfer:", user);
      
      // Fetch departments first to get department names
      let departments = [];
      try {
        const token = localStorage.getItem('token');
        const deptResponse = await fetch('https://localhost:7027/api/Department', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (deptResponse.ok) {
          departments = await deptResponse.json();
          console.log("Departments loaded:", departments);
        }
      } catch (deptError) {
        console.error('Error fetching departments:', deptError);
      }

      // Find user's department name
      const userDepartment = departments.find(dept => dept.departmentId === user.departmentId);
      const userDepartmentName = userDepartment?.name || 'IT'; // Fallback to 'IT'
      
      console.log("User department info:", {
        departmentId: user.departmentId,
        departmentName: userDepartmentName
      });

      // Fetch assets using service - WITH DEPARTMENT FILTERING
      try {
        const assetsResponse = await assetService.getMyAssets();
        console.log("My assets API response:", assetsResponse);
        
        // Handle the response structure properly
        let allMyAssets = [];
        if (assetsResponse.data && assetsResponse.data.success && Array.isArray(assetsResponse.data.data)) {
          allMyAssets = assetsResponse.data.data;
        } else if (Array.isArray(assetsResponse.data)) {
          allMyAssets = assetsResponse.data;
        } else {
          console.error('Unexpected assets response structure:', assetsResponse);
          setApiErrors(prev => ({ ...prev, assets: true }));
          toast.error('Failed to load assets data');
        }

        console.log("All my assets before filtering:", allMyAssets);
        
        // FILTER ASSETS BY USER'S DEPARTMENT
        const departmentAssets = allMyAssets.filter(asset => {
          const isSameDepartment = asset.departmentName === userDepartmentName;
          
          console.log(`Asset ${asset.assetName}:`, {
            assetDepartment: asset.departmentName,
            userDepartment: userDepartmentName,
            isSameDepartment: isSameDepartment
          });
          
          return isSameDepartment;
        });

        console.log("Department-filtered assets:", departmentAssets);
        setAssets(departmentAssets);
      } catch (assetsError) {
        console.error('Error fetching assets for transfer:', assetsError);
        setApiErrors(prev => ({ ...prev, assets: true }));
        toast.error('Failed to load assets');
      }

      // Fetch locations
      try {
        const token = localStorage.getItem('token');
        const response = await fetch('https://localhost:7027/api/Location', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (response.ok) {
          const locationsData = await response.json();
          console.log("Locations API response:", locationsData);
          
          let locationsArray = [];
          if (Array.isArray(locationsData)) {
            locationsArray = locationsData;
          } else if (locationsData.data && Array.isArray(locationsData.data)) {
            locationsArray = locationsData.data;
          } else if (locationsData.success && Array.isArray(locationsData.data)) {
            locationsArray = locationsData.data;
          }
          
          console.log("Locations loaded:", locationsArray);
          setLocations(locationsArray);
        } else {
          console.error('Locations API failed with status:', response.status);
          setApiErrors(prev => ({ ...prev, locations: true }));
          toast.error('Failed to load locations');
        }
      } catch (locationsError) {
        console.error('Error fetching locations:', locationsError);
        setApiErrors(prev => ({ ...prev, locations: true }));
        toast.error('Failed to load locations');
      }

      // Fetch transfer requests
      try {
        const transfersResponse = await assetService.getTransfers();
        console.log("All transfers API response:", transfersResponse);
        
        let allTransfers = [];
        
        if (Array.isArray(transfersResponse.data)) {
          allTransfers = transfersResponse.data;
        } else if (transfersResponse.data && Array.isArray(transfersResponse.data.data)) {
          allTransfers = transfersResponse.data.data;
        } else if (transfersResponse.data?.success && Array.isArray(transfersResponse.data.data)) {
          allTransfers = transfersResponse.data.data;
        }
        
        console.log("All transfers processed:", allTransfers);
        
        // Filter by current user
        const myRequests = allTransfers.filter(transfer => {
          const isMyTransfer = 
            (transfer.requestedBy && transfer.requestedBy.toLowerCase() === user.username?.toLowerCase()) ||
            (transfer.requestedById && transfer.requestedById === user.userId) ||
            (transfer.userId && transfer.userId === user.userId) ||
            (transfer.requestedByEmail && transfer.requestedByEmail.toLowerCase() === user.username?.toLowerCase());
          
          return isMyTransfer;
        });
        
        console.log("My transfer requests after filtering:", myRequests);
        
        // Sort by date (newest first)
        myRequests.sort((a, b) => {
          const dateA = new Date(a.requestedDate || a.createdDate || a.transferDate);
          const dateB = new Date(b.requestedDate || b.createdDate || b.transferDate);
          return dateB - dateA;
        });
        
        setMyTransferRequests(myRequests);
      } catch (transfersError) {
        console.error('Error fetching transfer requests:', transfersError);
        setApiErrors(prev => ({ ...prev, transfers: true }));
        toast.error('Failed to load transfer history');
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
    
    if (name === 'assetId') {
      const selectedAsset = assets.find(asset => asset.assetId === value);
      setCurrentLocation(selectedAsset ? selectedAsset.locationName : '');
    }
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleTransferRequest = async (e) => {
    e.preventDefault();
    
    if (!formData.assetId || !formData.toLocationId || !formData.description) {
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

      // Verify the asset belongs to the current user AND same department
      const isMyAsset = selectedAsset.requestedBy && 
                       selectedAsset.requestedBy.toLowerCase() === user.username.toLowerCase() &&
                       selectedAsset.departmentName === user.departmentName;

      if (!isMyAsset) {
        throw new Error('This asset is not assigned to you in your current department. You can only transfer assets assigned to you within your department.');
      }

      // Create the transfer request using service
      const transferRequest = {
        assetId: formData.assetId,
        toLocationId: parseInt(formData.toLocationId),
        description: formData.description,
        transferDate: formData.transferDate ? new Date(formData.transferDate).toISOString() : new Date().toISOString()
      };

      console.log('Submitting transfer request:', transferRequest);

      const response = await assetService.requestTransfer(transferRequest);
      console.log('Transfer request response:', response);

      // Handle response properly
      if (response.data?.success) {
        toast.success('Transfer request submitted for approval!');
        setFormData({
          assetId: '',
          toLocationId: '',
          description: '',
          transferDate: new Date().toISOString().split('T')[0]
        });
        setCurrentLocation('');
        fetchData(); // Refresh data
      } else {
        throw new Error(response.data?.message || 'Failed to create transfer request');
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Error creating transfer request';
      toast.error(errorMessage);
      console.error('Error creating transfer request:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelRequest = async (transferId) => {
    if (!window.confirm('Are you sure you want to cancel this transfer request?')) {
      return;
    }

    try {
      // Try different cancel endpoints
      let response;
      const token = localStorage.getItem('token');
      
      try {
        // First try the cancel endpoint with PUT
        response = await fetch(`https://localhost:7027/api/AssetTransfer/${transferId}/cancel`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
      } catch (firstError) {
        console.log('First cancel endpoint failed, trying alternative...');
        // Fallback to alternative endpoint
        response = await fetch(`https://localhost:7027/api/AssetTransfer/cancel/${transferId}`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
      }

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to cancel transfer request: ${response.status} ${errorText}`);
      }

      const data = await response.json();
      
      if (data.success) {
        toast.success('Transfer request cancelled successfully!');
        fetchData();
      } else {
        throw new Error(data.message || 'Failed to cancel transfer request');
      }
    } catch (error) {
      toast.error(error.message || 'Error cancelling transfer request');
      console.error('Error cancelling transfer request:', error);
    }
  };

  // Helper function to get status display
  const getStatusDisplay = (status) => {
    if (typeof status === 'string') {
      return status;
    }
    
    // Handle numeric status from backend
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
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case '1':
      case 'approved': return 'bg-green-100 text-green-800';
      case '2':
      case 'rejected': return 'bg-red-100 text-red-800';
      case '3':
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'cancelled': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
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
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Asset Transfer Requests</h1>
      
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
      
      {apiErrors.locations && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-4">
          <div className="flex items-center">
            <div className="text-yellow-500 mr-2">⚠️</div>
            <div>
              <p className="text-yellow-800 font-medium">Cannot load locations</p>
              <p className="text-yellow-600 text-sm">Location data is unavailable. You won't be able to select transfer destinations.</p>
            </div>
          </div>
        </div>
      )}
      
      {apiErrors.transfers && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-4">
          <div className="flex items-center">
            <div className="text-yellow-500 mr-2">⚠️</div>
            <div>
              <p className="text-yellow-800 font-medium">Cannot load transfer history</p>
              <p className="text-yellow-600 text-sm">Your previous transfer requests cannot be loaded.</p>
            </div>
          </div>
        </div>
      )}

      {/* Department Information - Remove after testing */}
      <div className="bg-blue-50 border border-blue-200 rounded-md p-4 mb-4">
        <h3 className="text-sm font-medium text-blue-800 mb-2">Department Information</h3>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <strong>User:</strong> {user?.username}
          </div>
          <div>
            <strong>Department:</strong> {user?.departmentId} - {user?.department || 'IT'}
          </div>
          <div>
            <strong>Your Assets:</strong> {assets.length}
          </div>
          <div>
            <strong>All Locations:</strong> {locations.length}
          </div>
        </div>
        {assets.length === 0 && (
          <p className="text-xs text-blue-600 mt-2">
            💡 No assets found in your department. You need assets assigned to you in the IT department to request transfers.
          </p>
        )}
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Transfer Form and Tables */}
        <div className="lg:col-span-3">
          {/* Transfer Request Form */}
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Request Asset Transfer</h2>
            <p className="text-sm text-gray-600 mb-6">
              Submit a transfer request for your assets. Requests require approval from department head or admin.
            </p>
            
            <form onSubmit={handleTransferRequest} className="space-y-4">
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
                        {asset.assetName} - {asset.assetCode || asset.formattedAssetCode} ({asset.departmentName})
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    {apiErrors.assets ? 'Assets unavailable' : `${assets.length} assets available for transfer in your department`}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">To Location *</label>
                  <select
                    name="toLocationId"
                    value={formData.toLocationId}
                    onChange={handleInputChange}
                    required
                    disabled={apiErrors.locations || locations.length === 0}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50"
                  >
                    <option value="">Select New Location</option>
                    {locations.map(location => (
                      <option key={location.locationId} value={location.locationId}>
                        {location.locationName}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    {apiErrors.locations ? 'Locations unavailable' : `${locations.length} locations available`}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Transfer Date</label>
                  <input
                    type="date"
                    name="transferDate"
                    value={formData.transferDate}
                    onChange={handleInputChange}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Current Location</label>
                  <div className="p-2 bg-gray-100 rounded-md text-sm min-h-[42px] flex items-center">
                    {currentLocation || 'Select an asset to see current location'}
                  </div>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason for Transfer *</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  required
                  rows={3}
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Explain why you need to transfer this asset..."
                />
              </div>
              
              <button
                type="submit"
                disabled={submitting || assets.length === 0 || locations.length === 0 || apiErrors.assets || apiErrors.locations}
                className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Transfer Request'}
              </button>
              
              {(assets.length === 0 && !apiErrors.assets) && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                  <p className="text-sm text-yellow-800">
                    <strong>No assets available for transfer in your department.</strong> You need to have assets assigned to you in the IT department to request transfers.
                  </p>
                  <p className="text-xs text-yellow-600 mt-1">
                    Check the "My Assets" page to see if you have any assets in the IT department, or contact your administrator.
                  </p>
                </div>
              )}
            </form>
          </div>

          {/* My Transfer Requests */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">My Transfer Requests</h2>
            
            {apiErrors.transfers ? (
              <div className="text-center py-8">
                <div className="text-yellow-400 text-6xl mb-4">⚠️</div>
                <p className="text-gray-500">Unable to load transfer requests</p>
                <p className="text-sm text-gray-400 mt-1">There's a server error preventing transfer history loading</p>
              </div>
            ) : myTransferRequests.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Asset</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">To Location</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Request Date</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {myTransferRequests.map(transfer => (
                      <tr key={transfer.transferId} className="hover:bg-gray-50">
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            {transfer.assetName || 'Unknown Asset'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {transfer.assetCode || transfer.formattedAssetCode || 'N/A'}
                          </div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {transfer.toLocationName || 'Unknown Location'}
                          </div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs rounded-full ${getStatusBadgeClass(transfer.status)}`}>
                            {getStatusDisplay(transfer.status)}
                          </span>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                          {transfer.requestedDate ? new Date(transfer.requestedDate).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-sm font-medium">
                          {(transfer.status === 0 || transfer.status === 'Pending') && (
                            <button
                              onClick={() => handleCancelRequest(transfer.transferId)}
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
                <p className="text-gray-500">No transfer requests yet</p>
                <p className="text-sm text-gray-400 mt-1">Your transfer requests will appear here</p>
              </div>
            )}
          </div>
        </div>

        {/* Transfer Guidelines Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow-md p-6 sticky top-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Transfer Guidelines</h2>
            <div className="space-y-3">
              <div className="flex items-start">
                <span className="text-blue-500 mr-2">ℹ️</span>
                <span className="text-sm text-gray-600">You can only transfer assets assigned to you</span>
              </div>
              <div className="flex items-start">
                <span className="text-blue-500 mr-2">ℹ️</span>
                <span className="text-sm text-gray-600">All transfers require approval from department head/admin</span>
              </div>
              <div className="flex items-start">
                <span className="text-blue-500 mr-2">ℹ️</span>
                <span className="text-sm text-gray-600">Provide clear reason for the transfer request</span>
              </div>
              <div className="flex items-start">
                <span className="text-blue-500 mr-2">ℹ️</span>
                <span className="text-sm text-gray-600">You can cancel pending requests anytime</span>
              </div>
              <div className="flex items-start">
                <span className="text-blue-500 mr-2">ℹ️</span>
                <span className="text-sm text-gray-600">Check the status of your requests below</span>
              </div>
              <div className="flex items-start">
                <span className="text-blue-500 mr-2">ℹ️</span>
                <span className="text-sm text-gray-600">Only assets in your current department (IT) are available</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StaffAssetTransfer;
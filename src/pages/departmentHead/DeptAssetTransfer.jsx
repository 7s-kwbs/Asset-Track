import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { toast } from 'react-toastify';

const DeptAssetTransfer = () => {
  const { user } = useContext(AuthContext);
  const [formData, setFormData] = useState({
    assetId: '',
    toLocationId: '',
    description: '',
    transferDate: new Date().toISOString().split('T')[0]
  });
  const [assets, setAssets] = useState([]);
  const [locations, setLocations] = useState([]);
  const [transferRequests, setTransferRequests] = useState([]);
  const [recentTransfers, setRecentTransfers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [currentLocation, setCurrentLocation] = useState('');
  const [currentAssetDepartment, setCurrentAssetDepartment] = useState('');
  const [toLocationDepartment, setToLocationDepartment] = useState('');
  const [requiresAdminApproval, setRequiresAdminApproval] = useState(false);

  // Fetch assets, locations, transfer requests, and recent transfers
  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      // Use the department assets endpoint directly
      const assetsResponse = await fetch('https://localhost:7027/api/Asset/department', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (assetsResponse.ok) {
        const assetsData = await assetsResponse.json();
        console.log('🔍 DEPARTMENT ASSETS RESPONSE:', assetsData);
        
        let departmentAssets = [];
        
        // Handle different response structures
        if (Array.isArray(assetsData)) {
          departmentAssets = assetsData;
        } else if (assetsData.data && Array.isArray(assetsData.data)) {
          departmentAssets = assetsData.data;
        } else if (assetsData.success && Array.isArray(assetsData.data)) {
          departmentAssets = assetsData.data;
        }
        
        setAssets(departmentAssets);
        console.log('✅ DEPARTMENT ASSETS:', departmentAssets);
      }

      // Fetch locations with department information
      const locationsResponse = await fetch('https://localhost:7027/api/Location', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (locationsResponse.ok) {
        const locationsData = await locationsResponse.json();
        console.log('🔍 LOCATIONS WITH DEPARTMENTS:', locationsData);
        
        let locationsList = [];
        if (Array.isArray(locationsData)) {
          locationsList = locationsData;
        } else if (locationsData.data && Array.isArray(locationsData.data)) {
          locationsList = locationsData.data;
        } else if (locationsData.success && Array.isArray(locationsData.data)) {
          locationsList = locationsData.data;
        }
        
        setLocations(locationsList);
      }

      // Fetch transfer requests
      const transfersResponse = await fetch('https://localhost:7027/api/AssetTransfer', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (transfersResponse.ok) {
        const allTransfers = await transfersResponse.json();
        console.log('🔍 ALL TRANSFERS:', allTransfers);
        
        // Filter only pending requests
        const pendingRequests = allTransfers.filter(request => 
          request.status === 'Pending' || request.status === 0
        );
        setTransferRequests(pendingRequests);
        
        // Filter completed transfers for recent activities
        const completedTransfers = allTransfers.filter(request => 
          request.status === 'Approved' || request.status === 1 || 
          request.status === 'Rejected' || request.status === 2
        );
        completedTransfers.sort((a, b) => {
          const dateA = new Date(a.approvalDate || a.requestedDate || 0);
          const dateB = new Date(b.approvalDate || b.requestedDate || 0);
          return dateB - dateA;
        });
        setRecentTransfers(completedTransfers.slice(0, 10));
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
      // Find the selected asset and set current location and department
      const selectedAsset = assets.find(asset => 
        (asset.assetId === value) || (asset.id === value)
      );
      if (selectedAsset) {
        setCurrentLocation(selectedAsset.locationName || selectedAsset.location?.name || '');
        setCurrentAssetDepartment(selectedAsset.departmentName || selectedAsset.department?.name || '');
        
        console.log('🔍 SELECTED ASSET:', {
          asset: selectedAsset.assetName || selectedAsset.name,
          location: selectedAsset.locationName || selectedAsset.location?.name,
          department: selectedAsset.departmentName || selectedAsset.department?.name,
          departmentId: selectedAsset.departmentId
        });
      } else {
        setCurrentLocation('');
        setCurrentAssetDepartment('');
      }
      // Check if transfer requires admin approval when asset changes
      checkAdminApprovalRequirement(value, formData.toLocationId);
    }
    
    if (name === 'toLocationId') {
      // Find the selected location and set its department
      const selectedLocation = locations.find(loc => 
        (loc.locationId === parseInt(value)) || (loc.id === parseInt(value))
      );
      if (selectedLocation) {
        setToLocationDepartment(selectedLocation.departmentName || selectedLocation.department?.name || '');
        console.log('🔍 SELECTED LOCATION:', {
          location: selectedLocation.locationName || selectedLocation.name,
          department: selectedLocation.departmentName || selectedLocation.department?.name,
          departmentId: selectedLocation.departmentId
        });
      } else {
        setToLocationDepartment('');
      }
      // Check if transfer requires admin approval when location changes
      checkAdminApprovalRequirement(formData.assetId, value);
    }
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Check if transfer requires admin approval
  const checkAdminApprovalRequirement = (assetId, toLocationId) => {
    if (!assetId || !toLocationId) {
      setRequiresAdminApproval(false);
      return;
    }

    const selectedAsset = assets.find(asset => 
      (asset.assetId === assetId) || (asset.id === assetId)
    );
    const selectedLocation = locations.find(loc => 
      (loc.locationId === parseInt(toLocationId)) || (loc.id === parseInt(toLocationId))
    );

    if (selectedAsset && selectedLocation) {
      const assetDeptId = selectedAsset.departmentId;
      const locationDeptId = selectedLocation.departmentId;
      
      const isCrossDepartment = assetDeptId !== locationDeptId;
      setRequiresAdminApproval(isCrossDepartment);
      
      console.log('🔍 APPROVAL CHECK:', {
        assetDeptId,
        locationDeptId,
        isCrossDepartment,
        requiresAdminApproval: isCrossDepartment
      });
    } else {
      setRequiresAdminApproval(false);
    }
  };

  const handleTransferRequest = async (e) => {
    e.preventDefault();
    
    if (!formData.assetId || !formData.toLocationId) {
      toast.error('Please select both asset and destination location');
      return;
    }

    setSubmitting(true);

    try {
      const token = localStorage.getItem('token');
      
      // Find the selected asset to get its current location ID
      const selectedAsset = assets.find(asset => 
        (asset.assetId === formData.assetId) || (asset.id === formData.assetId)
      );
      if (!selectedAsset) {
        throw new Error('Selected asset not found');
      }

      // Prepare transfer data
      const transferData = {
        assetId: formData.assetId,
        toLocationId: parseInt(formData.toLocationId),
        description: formData.description,
        transferDate: formData.transferDate ? new Date(formData.transferDate).toISOString() : new Date().toISOString()
      };

      console.log('🔍 SUBMITTING TRANSFER:', transferData);

      const response = await fetch('https://localhost:7027/api/AssetTransfer/request', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(transferData)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Server response error:', errorText);
        throw new Error(errorText || 'Failed to create transfer request');
      }

      const data = await response.json();
      console.log('Transfer response:', data);
      
      if (data.success) {
        if (requiresAdminApproval) {
          toast.success('Transfer request created successfully! This requires Admin approval due to cross-department transfer.');
        } else {
          toast.success('Transfer completed successfully! Asset location updated.');
        }
        
        // Reset form
        setFormData({
          assetId: '',
          toLocationId: '',
          description: '',
          transferDate: new Date().toISOString().split('T')[0]
        });
        setCurrentLocation('');
        setCurrentAssetDepartment('');
        setToLocationDepartment('');
        setRequiresAdminApproval(false);
        
        // Refresh data
        fetchData();
      } else {
        throw new Error(data.message || 'Failed to create transfer request');
      }
    } catch (error) {
      toast.error(error.message || 'Error creating transfer request');
      console.error('Error creating transfer request:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveTransfer = async (transferId) => {
    try {
      const token = localStorage.getItem('token');
      
      // Check if this transfer requires admin approval
      const transfer = transferRequests.find(t => t.transferId === transferId);
      if (transfer && (transfer.isCrossDepartment || transfer.requiresAdminApproval)) {
        toast.info('This transfer requires Admin approval and cannot be approved by Department Head.');
        return;
      }

      const response = await fetch(`https://localhost:7027/api/AssetTransfer/approve/${transferId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to approve transfer');
      }

      const data = await response.json();
      console.log('Approve response:', data);
      
      if (data.success) {
        toast.success('Transfer approved successfully!');
        fetchData();
      } else {
        throw new Error(data.message || 'Failed to approve transfer');
      }
    } catch (error) {
      toast.error(error.message || 'Error approving transfer');
      console.error('Error approving transfer:', error);
    }
  };

  // Filter transfer requests that Department Head can approve
  const getApprovableTransfers = () => {
    return transferRequests.filter(transfer => {
      // Department Head can only approve transfers within same department
      return !transfer.isCrossDepartment && !transfer.requiresAdminApproval;
    });
  };

  // Get transfers that require admin approval
  const getAdminApprovalTransfers = () => {
    return transferRequests.filter(transfer => {
      return transfer.isCrossDepartment || transfer.requiresAdminApproval;
    });
  };

  const approvableTransfers = getApprovableTransfers();
  const adminApprovalTransfers = getAdminApprovalTransfers();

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
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Asset Transfer Management</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Transfer Form and Tables */}
        <div className="lg:col-span-3">
          {/* Transfer Form */}
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Transfer Asset</h2>
            
            {requiresAdminApproval && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-4">
                <div className="flex items-center">
                  <div className="text-yellow-600 mr-3">⚠️</div>
                  <div>
                    <p className="text-yellow-800 font-medium">Admin Approval Required</p>
                    <p className="text-yellow-700 text-sm">
                      This transfer involves moving assets to a different department and requires Admin approval.
                    </p>
                  </div>
                </div>
              </div>
            )}
            
            <form onSubmit={handleTransferRequest} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Select Asset *</label>
                  <select
                    name="assetId"
                    value={formData.assetId}
                    onChange={handleInputChange}
                    required
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Select Asset from Your Department</option>
                    {assets.map(asset => (
                      <option key={asset.assetId || asset.id} value={asset.assetId || asset.id}>
                        {asset.assetName || asset.name} - {asset.assetCode || 'No Code'}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    {assets.length} {assets.length === 1 ? 'asset' : 'assets'} available in your department
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">To Location *</label>
                  <select
                    name="toLocationId"
                    value={formData.toLocationId}
                    onChange={handleInputChange}
                    required
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Select New Location</option>
                    {locations.map(location => (
                      <option key={location.locationId || location.id} value={location.locationId || location.id}>
                        {location.locationName || location.name} 
                        {location.departmentName ? ` (${location.departmentName})` : ''}
                      </option>
                    ))}
                  </select>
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

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Asset Department</label>
                  <div className="p-2 bg-gray-100 rounded-md text-sm min-h-[42px] flex items-center">
                    {currentAssetDepartment || user.departmentName || 'Select an asset'}
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Destination Department</label>
                  <div className={`p-2 rounded-md text-sm min-h-[42px] flex items-center ${
                    requiresAdminApproval ? 'bg-yellow-100 border border-yellow-300' : 'bg-gray-100'
                  }`}>
                    {toLocationDepartment || 'Select a location'}
                    {requiresAdminApproval && <span className="ml-2 text-yellow-600">⚠️</span>}
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Your Department</label>
                  <div className="p-2 bg-blue-50 rounded-md text-sm min-h-[42px] flex items-center border border-blue-200">
                    {user.departmentName || 'Your Department'}
                  </div>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={3}
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Reason for transfer"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {submitting ? 'Processing...' : requiresAdminApproval ? 'Request Transfer' : 'Transfer Asset'}
                </button>
                
                {requiresAdminApproval && (
                  <span className="text-sm text-yellow-600 flex items-center">
                    <span className="mr-2">⚠️</span>
                    Requires Admin Approval
                  </span>
                )}
              </div>
            </form>
          </div>

          {/* Staff Transfer Requests - Department Head Can Approve */}
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Transfer Requests You Can Approve</h2>
            <p className="text-sm text-gray-600 mb-4">
              These are transfer requests within your department that you can approve or reject.
            </p>
            
            {approvableTransfers.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Staff Name</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Asset</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">From → To</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Request Date</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {approvableTransfers.map(transfer => (
                      <tr key={transfer.transferId} className="hover:bg-gray-50">
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            {transfer.requestedBy || 'Unknown Staff'}
                          </div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            {transfer.assetName || 'Unknown Asset'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {transfer.assetCode || 'N/A'}
                          </div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {transfer.fromLocationName || 'Unknown Location'}
                          </div>
                          <div className="text-sm text-gray-500">→</div>
                          <div className="text-sm text-gray-900">
                            {transfer.toLocationName || 'Unknown Location'}
                          </div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                          {transfer.requestedDate ? new Date(transfer.requestedDate).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleApproveTransfer(transfer.transferId)}
                              className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleRejectTransfer(transfer.transferId)}
                              className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700"
                            >
                              Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="text-gray-400 text-6xl mb-4">✅</div>
                <p className="text-gray-500">No pending transfer requests to approve</p>
                <p className="text-sm text-gray-400 mt-1">All transfer requests within your department have been processed</p>
              </div>
            )}
          </div>

          {/* Transfer Requests Requiring Admin Approval */}
          {adminApprovalTransfers.length > 0 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg shadow-md p-6 mb-6">
              <h2 className="text-xl font-semibold text-yellow-800 mb-4">Transfers Requiring Admin Approval</h2>
              <p className="text-sm text-yellow-700 mb-4">
                These transfer requests involve cross-department transfers and require Admin approval.
              </p>
              
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-yellow-200">
                  <thead className="bg-yellow-100">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-yellow-800 uppercase tracking-wider">Staff Name</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-yellow-800 uppercase tracking-wider">Asset</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-yellow-800 uppercase tracking-wider">From → To</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-yellow-800 uppercase tracking-wider">Request Date</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-yellow-800 uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="bg-yellow-50 divide-y divide-yellow-200">
                    {adminApprovalTransfers.map(transfer => (
                      <tr key={transfer.transferId} className="hover:bg-yellow-100">
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-yellow-900">
                            {transfer.requestedBy || 'Unknown Staff'}
                          </div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-yellow-900">
                            {transfer.assetName || 'Unknown Asset'}
                          </div>
                          <div className="text-sm text-yellow-700">
                            {transfer.assetCode || 'N/A'}
                          </div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="text-sm text-yellow-900">
                            {transfer.fromLocationName || 'Unknown Location'}
                          </div>
                          <div className="text-sm text-yellow-700">→</div>
                          <div className="text-sm text-yellow-900">
                            {transfer.toLocationName || 'Unknown Location'}
                          </div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-sm text-yellow-700">
                          {transfer.requestedDate ? new Date(transfer.requestedDate).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <span className="px-2 py-1 text-xs rounded-full bg-yellow-100 text-yellow-800">
                            Awaiting Admin Approval
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Recent Transfer Activities */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Recent Transfer Activities</h2>
            
            {recentTransfers.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Asset</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">From → To</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Processed By</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {recentTransfers.map(transfer => (
                      <tr key={transfer.transferId} className="hover:bg-gray-50">
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            {transfer.assetName || 'Unknown Asset'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {transfer.assetCode || 'N/A'}
                          </div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {transfer.fromLocationName || 'Unknown Location'}
                          </div>
                          <div className="text-sm text-gray-500">→</div>
                          <div className="text-sm text-gray-900">
                            {transfer.toLocationName || 'Unknown Location'}
                          </div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            transfer.status === 'Approved' 
                              ? 'bg-green-100 text-green-800' 
                              : transfer.status === 'Rejected'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-gray-100 text-gray-800'
                          }`}>
                            {transfer.status || 'Unknown'}
                          </span>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                          {transfer.processedDate 
                            ? new Date(transfer.processedDate).toLocaleDateString() 
                            : transfer.requestedDate 
                              ? new Date(transfer.requestedDate).toLocaleDateString()
                              : 'N/A'
                          }
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                          {transfer.approvedBy || transfer.requestedBy || 'System'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="text-gray-400 text-6xl mb-4">📊</div>
                <p className="text-gray-500">No recent transfer activities</p>
                <p className="text-sm text-gray-400 mt-1">Approved or rejected transfers will appear here</p>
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
                <span className="text-green-500 mr-2">✓</span>
                <span className="text-sm text-gray-600">You can only transfer assets from your department</span>
              </div>
              <div className="flex items-start">
                <span className="text-green-500 mr-2">✓</span>
                <span className="text-sm text-gray-600">Within-department transfers can be approved directly</span>
              </div>
              <div className="flex items-start">
                <span className="text-yellow-500 mr-2">⚠</span>
                <span className="text-sm text-gray-600">Cross-department transfers require Admin approval</span>
              </div>
              <div className="flex items-start">
                <span className="text-green-500 mr-2">✓</span>
                <span className="text-sm text-gray-600">Provide clear description for tracking</span>
              </div>
              <div className="flex items-start">
                <span className="text-green-500 mr-2">✓</span>
                <span className="text-sm text-gray-600">Review staff requests promptly</span>
              </div>
              <div className="flex items-start">
                <span className="text-blue-500 mr-2">ℹ</span>
                <span className="text-sm text-gray-600">Your Department: {user.departmentName}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeptAssetTransfer;
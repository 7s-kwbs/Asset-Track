// src/pages/staff/StaffAssetDepreciation.jsx
import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { assetService } from '../../services/assetService';
import { depreciationService } from '../../services/depreciationService';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { toast } from 'react-toastify';

const StaffAssetDepreciation = () => {
  const { user } = useContext(AuthContext);
  const [assets, setAssets] = useState([]);
  const [depreciations, setDepreciations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [assetDepreciations, setAssetDepreciations] = useState([]);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedDepreciation, setSelectedDepreciation] = useState(null);

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [fiscalYearFilter, setFiscalYearFilter] = useState('All');

  useEffect(() => {
    fetchData();
  }, [user]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch staff's assigned assets
      const assetsResponse = await assetService.getMyAssets();
      let assetsData = [];

      // Handle different response structures
      if (Array.isArray(assetsResponse.data)) {
        assetsData = assetsResponse.data;
      } else if (assetsResponse.data && Array.isArray(assetsResponse.data.data)) {
        assetsData = assetsResponse.data.data;
      } else if (assetsResponse.data && Array.isArray(assetsResponse.data.items)) {
        assetsData = assetsResponse.data.items;
      } else if (assetsResponse.data && assetsResponse.data.success && Array.isArray(assetsResponse.data.data)) {
        assetsData = assetsResponse.data.data;
      }

      console.log('Staff assets:', assetsData);
      setAssets(assetsData);

      // Fetch all depreciation records
      const depreciationResponse = await depreciationService.getDepreciations();
      
      // Handle different response structures for depreciations
      let depreciationsData = [];
      if (Array.isArray(depreciationResponse.data)) {
        depreciationsData = depreciationResponse.data;
      } else if (depreciationResponse.data && Array.isArray(depreciationResponse.data.data)) {
        depreciationsData = depreciationResponse.data.data;
      } else if (depreciationResponse.data && depreciationResponse.data.data && Array.isArray(depreciationResponse.data.data)) {
        depreciationsData = depreciationResponse.data.data;
      } else if (depreciationResponse.data && depreciationResponse.data.success && Array.isArray(depreciationResponse.data.data)) {
        depreciationsData = depreciationResponse.data.data;
      }

      // Filter depreciations for staff's assets
      const staffAssetIds = assetsData.map(asset => asset.assetId || asset.id);
      const staffDepreciations = (depreciationsData || []).filter(depreciation => 
        staffAssetIds.includes(depreciation.assetId)
      );

      console.log('Staff depreciations:', staffDepreciations);
      setDepreciations(staffDepreciations);

    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load depreciation data');
      toast.error('Failed to load depreciation data');
    } finally {
      setLoading(false);
    }
  };

  const handleViewAssetDepreciations = async (assetId) => {
    try {
      setSelectedAssetId(assetId);
      const response = await depreciationService.getDepreciationsByAssetId(assetId);
      
      let assetDepreciationsData = [];
      if (Array.isArray(response.data)) {
        assetDepreciationsData = response.data;
      } else if (response.data && Array.isArray(response.data.data)) {
        assetDepreciationsData = response.data.data;
      } else if (response.data && response.data.success && Array.isArray(response.data.data)) {
        assetDepreciationsData = response.data.data;
      }
      
      setAssetDepreciations(assetDepreciationsData);
    } catch (err) {
      setError('Failed to load asset depreciations');
      console.error('Error fetching asset depreciations:', err);
      toast.error('Failed to load asset depreciation history');
    }
  };

  const handleViewDetails = (depreciation) => {
    setSelectedDepreciation(depreciation);
    setShowDetailsModal(true);
  };

  const getDepreciationFactorText = (factor) => {
    switch (factor) {
      case 3: return '3/3 (100%) - Full Year';
      case 2: return '2/3 (66.67%) - Mid Year';
      case 1: return '1/3 (33.33%) - Late Year';
      default: return `${factor}/3`;
    }
  };

  // Calculate staff depreciation statistics
  const staffStats = {
    totalAssets: assets.length,
    assetsWithDepreciation: [...new Set(depreciations.map(d => d.assetId))].length,
    totalDepreciations: depreciations.length,
    totalDepreciatedAmount: depreciations.reduce((sum, d) => sum + (d.depreciatedAmount || 0), 0)
  };

  // Get unique fiscal years for filter
  const fiscalYears = [...new Set(depreciations
    .filter(d => d.nepaliFiscalYear)
    .map(d => d.nepaliFiscalYear)
    .sort((a, b) => b - a)
  )];

  // Safely handle filtering - ensure depreciations is always an array
  const filteredDepreciations = Array.isArray(depreciations) 
    ? depreciations.filter(depreciation => {
        // Search filter
        const matchesSearch = searchTerm === '' || 
          (depreciation.assetName && depreciation.assetName.toLowerCase().includes(searchTerm.toLowerCase())) ||
          (depreciation.assetCode && depreciation.assetCode.toLowerCase().includes(searchTerm.toLowerCase()));

        // Fiscal year filter
        const matchesFiscalYear = fiscalYearFilter === 'All' || 
          depreciation.nepaliFiscalYear?.toString() === fiscalYearFilter;

        return matchesSearch && matchesFiscalYear;
      })
    : [];

  if (loading) return <LoadingSpinner />;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">My Asset Depreciation</h1>
        <p className="text-gray-600">
          View depreciation history for assets assigned to you
        </p>
      </div>

      {/* Status Messages */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {assets.length === 0 && (
        <div className="bg-blue-100 border border-blue-400 text-blue-700 px-4 py-3 rounded mb-4">
          No assets assigned to you. Depreciation will be shown here when you have assigned assets.
        </div>
      )}

      {/* Staff Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-6 text-center">
          <div className="text-2xl font-bold text-blue-600">{staffStats.totalAssets}</div>
          <div className="text-gray-600">My Assets</div>
        </div>
        <div className="bg-white rounded-lg shadow p-6 text-center">
          <div className="text-2xl font-bold text-green-600">{staffStats.assetsWithDepreciation}</div>
          <div className="text-gray-600">Assets with Depreciation</div>
        </div>
        <div className="bg-white rounded-lg shadow p-6 text-center">
          <div className="text-2xl font-bold text-purple-600">{staffStats.totalDepreciations}</div>
          <div className="text-gray-600">Depreciation Records</div>
        </div>
        <div className="bg-white rounded-lg shadow p-6 text-center">
          <div className="text-2xl font-bold text-red-600">
            ${staffStats.totalDepreciatedAmount.toFixed(2)}
          </div>
          <div className="text-gray-600">Total Depreciated</div>
        </div>
      </div>

      {/* Asset Selection for Specific View */}
      <div className="bg-white shadow-md rounded p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">View Asset Depreciation History</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            label="Select Asset"
            value={selectedAssetId}
            onChange={(e) => handleViewAssetDepreciations(e.target.value)}
            options={[
              { value: '', label: 'Select an asset...' },
              ...assets.map(asset => ({
                value: asset.assetId || asset.id,
                label: `${asset.assetCode || 'N/A'} - ${asset.assetName || asset.name}`
              }))
            ]}
          />
        </div>
      </div>

      {/* Asset-Specific Depreciations */}
      {selectedAssetId && assetDepreciations.length > 0 && (
        <div className="bg-white shadow-md rounded p-6 mb-6">
          <h3 className="text-lg font-semibold mb-4">
            Depreciation History for Selected Asset
            <Button 
              variant="outline" 
              size="sm" 
              className="ml-4"
              onClick={() => setSelectedAssetId('')}
            >
              View All My Depreciations
            </Button>
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Fiscal Year</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Depreciation Factor</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Rate</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Previous Value</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Depreciated Amount</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">New Value</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Applied Date</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody>
                {assetDepreciations.map((dep) => (
                  <tr key={dep.depreciationId} className="hover:bg-gray-50">
                    <td className="px-4 py-2">{dep.nepaliFiscalYear}</td>
                    <td className="px-4 py-2">{getDepreciationFactorText(dep.depreciationFactor)}</td>
                    <td className="px-4 py-2">{dep.rate}%</td>
                    <td className="px-4 py-2">${dep.previousValue?.toFixed(2)}</td>
                    <td className="px-4 py-2 text-red-600">-${dep.depreciatedAmount?.toFixed(2)}</td>
                    <td className="px-4 py-2 text-green-600">${dep.newValue?.toFixed(2)}</td>
                    <td className="px-4 py-2">{new Date(dep.appliedDate).toLocaleDateString()}</td>
                    <td className="px-4 py-2">
                      <button
                        onClick={() => handleViewDetails(dep)}
                        className="text-indigo-600 hover:text-indigo-900 text-sm"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* All Staff Depreciations Section (only show if no specific asset selected) */}
      {!selectedAssetId && (
        <>
          {/* Filters Section */}
          <div className="bg-white shadow-md rounded p-6 mb-6">
            <h2 className="text-lg font-semibold mb-4">Filters</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Search"
                placeholder="Search by asset name or code"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              
              <Select
                label="Fiscal Year"
                value={fiscalYearFilter}
                onChange={(e) => setFiscalYearFilter(e.target.value)}
                options={[
                  { value: 'All', label: 'All Fiscal Years' },
                  ...fiscalYears.map(year => ({
                    value: year.toString(),
                    label: `FY ${year}`
                  }))
                ]}
              />
            </div>
          </div>

          {/* Results Count */}
          <div className="mb-4">
            <p className="text-gray-600">
              Showing {filteredDepreciations.length} of {Array.isArray(depreciations) ? depreciations.length : 0} depreciation records for your assets
            </p>
          </div>

          {/* All Staff Depreciations Table */}
          <div className="bg-white shadow-md rounded overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Asset</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fiscal Year</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Depreciation Factor</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rate</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Previous Value</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Depreciated Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">New Value</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Applied Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {Array.isArray(filteredDepreciations) && filteredDepreciations.map((depreciation) => (
                  <tr key={depreciation.depreciationId} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">
                        {depreciation.assetName || 'N/A'}
                      </div>
                      <div className="text-sm text-gray-500">
                        {depreciation.assetCode || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {depreciation.categoryName || 'N/A'}
                      {depreciation.depreciationCategory && (
                        <div className="text-xs text-gray-500">
                          Cat. {depreciation.depreciationCategory}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {depreciation.nepaliFiscalYear || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {getDepreciationFactorText(depreciation.depreciationFactor)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {depreciation.rate}%
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      ${depreciation.previousValue?.toFixed(2) || '0.00'}
                    </td>
                    <td className="px-6 py-4 text-sm text-red-600 font-medium">
                      -${depreciation.depreciatedAmount?.toFixed(2) || '0.00'}
                    </td>
                    <td className="px-6 py-4 text-sm text-green-600 font-medium">
                      ${depreciation.newValue?.toFixed(2) || '0.00'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {depreciation.appliedDate ? new Date(depreciation.appliedDate).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleViewDetails(depreciation)}
                        className="text-indigo-600 hover:text-indigo-900 text-sm"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {(!Array.isArray(filteredDepreciations) || filteredDepreciations.length === 0) && (
              <div className="text-center py-12">
                <div className="text-gray-400 text-6xl mb-4">📊</div>
                <p className="text-gray-500 text-lg">No depreciation records found</p>
                <p className="text-gray-400 mt-2">
                  {(!Array.isArray(depreciations) || depreciations.length === 0) 
                    ? 'No depreciation has been applied to your assets yet. Depreciation is automatically applied when assets are created/approved.' 
                    : 'No records match your search criteria'}
                </p>
              </div>
            )}
          </div>
        </>
      )}

      {/* Depreciation Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title="Depreciation Details"
        size="lg"
      >
        {selectedDepreciation && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold">Asset:</h4>
              <p className="mb-2">{selectedDepreciation.assetName || 'N/A'}</p>
              <p className="text-sm text-gray-600">Code: {selectedDepreciation.assetCode || 'N/A'}</p>
            </div>
            <div>
              <h4 className="font-semibold">Category:</h4>
              <p className="mb-2">{selectedDepreciation.categoryName || 'N/A'}</p>
              <p className="text-sm text-gray-600">Depreciation Category: {selectedDepreciation.depreciationCategory || 'N/A'}</p>
            </div>
            <div>
              <h4 className="font-semibold">Fiscal Year:</h4>
              <p className="mb-2">{selectedDepreciation.nepaliFiscalYear || 'N/A'}</p>
            </div>
            <div>
              <h4 className="font-semibold">Depreciation Factor:</h4>
              <p className="mb-2">{getDepreciationFactorText(selectedDepreciation.depreciationFactor)}</p>
            </div>
            <div>
              <h4 className="font-semibold">Rate:</h4>
              <p className="mb-2">{selectedDepreciation.rate}%</p>
            </div>
            <div>
              <h4 className="font-semibold">Applied Date:</h4>
              <p className="mb-2">{selectedDepreciation.appliedDate ? new Date(selectedDepreciation.appliedDate).toLocaleDateString() : 'N/A'}</p>
            </div>
            <div>
              <h4 className="font-semibold">Previous Value:</h4>
              <p className="mb-2">${selectedDepreciation.previousValue?.toFixed(2) || '0.00'}</p>
            </div>
            <div>
              <h4 className="font-semibold">Depreciated Amount:</h4>
              <p className="mb-2 text-red-600">-${selectedDepreciation.depreciatedAmount?.toFixed(2) || '0.00'}</p>
            </div>
            <div>
              <h4 className="font-semibold">New Value:</h4>
              <p className="mb-2 text-green-600">${selectedDepreciation.newValue?.toFixed(2) || '0.00'}</p>
            </div>
            <div>
              <h4 className="font-semibold">Applied By:</h4>
              <p className="mb-2">{selectedDepreciation.appliedBy || 'N/A'}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default StaffAssetDepreciation;
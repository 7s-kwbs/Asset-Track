// src/pages/admin/AssetDepreciation.jsx
import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { assetService } from '../../services/assetService';
import { depreciationService } from '../../services/depreciationService';

const AssetDepreciation = () => {
  const { user } = useContext(AuthContext);
  const [depreciations, setDepreciations] = useState([]);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedDepreciation, setSelectedDepreciation] = useState(null);
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [assetDepreciations, setAssetDepreciations] = useState([]);

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [fiscalYearFilter, setFiscalYearFilter] = useState('All');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Fetch assets
      const assetsResponse = await assetService.getAssets();
      let assetsData = [];
      
      // Handle different possible response structures
      if (Array.isArray(assetsResponse.data)) {
        assetsData = assetsResponse.data;
      } else if (assetsResponse.data && Array.isArray(assetsResponse.data.assets)) {
        assetsData = assetsResponse.data.assets;
      } else if (assetsResponse.data && Array.isArray(assetsResponse.data.items)) {
        assetsData = assetsResponse.data.items;
      } else if (assetsResponse.data && Array.isArray(assetsResponse.data.data)) {
        assetsData = assetsResponse.data.data;
      } else if (assetsResponse.data && assetsResponse.data.data && Array.isArray(assetsResponse.data.data)) {
        assetsData = assetsResponse.data.data;
      }
      setAssets(assetsData);

      // Fetch depreciation records
      const depreciationResponse = await depreciationService.getDepreciations();
      
      // Handle different possible response structures for depreciations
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
      
      console.log('Depreciations data:', depreciationsData);
      setDepreciations(depreciationsData || []);

    } catch (err) {
      setError('Failed to load data');
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleViewAssetDepreciations = async (assetId) => {
    try {
      setSelectedAssetId(assetId);
      setProcessing(true);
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
    } finally {
      setProcessing(false);
    }
  };

  const handleRemoveDepreciation = async (depreciationId) => {
    if (!window.confirm('Are you sure you want to remove this depreciation record?')) {
      return;
    }

    setProcessing(true);
    setError('');

    try {
      const response = await depreciationService.removeDepreciation(depreciationId);
      
      if (response.data.success) {
        setSuccess('Depreciation record removed successfully!');
        fetchData();
        // Also refresh asset-specific depreciations if viewing them
        if (selectedAssetId) {
          handleViewAssetDepreciations(selectedAssetId);
        }
      } else {
        setError(response.data.message || 'Failed to remove depreciation');
      }

    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove depreciation');
      console.error('Depreciation removal error:', err);
    } finally {
      setProcessing(false);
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

  const canRemoveDepreciation = (depreciation) => {
    return user.role === 'Admin' || user.role === 'DepartmentHead';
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
          (depreciation.appliedBy && depreciation.appliedBy.toLowerCase().includes(searchTerm.toLowerCase())) ||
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
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Asset Depreciation Management</h1>
          <p className="text-gray-600 mt-1">
            Depreciation is automatically applied when assets are created/approved based on their category
          </p>
        </div>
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
              View All Depreciations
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
                    <td className="px-4 py-2 space-x-2">
                      <button
                        onClick={() => handleViewDetails(dep)}
                        className="text-indigo-600 hover:text-indigo-900 text-sm"
                      >
                        View
                      </button>
                      {canRemoveDepreciation(dep) && (
                        <button
                          onClick={() => handleRemoveDepreciation(dep.depreciationId)}
                          className="text-red-600 hover:text-red-900 text-sm"
                        >
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* All Depreciations Section (only show if no specific asset selected) */}
      {!selectedAssetId && (
        <>
          {/* Filters Section */}
          <div className="bg-white shadow-md rounded p-6 mb-6">
            <h2 className="text-lg font-semibold mb-4">Filters</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Search"
                placeholder="Search by asset name, code, or applied by"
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
              Showing {filteredDepreciations.length} of {Array.isArray(depreciations) ? depreciations.length : 0} depreciation records
            </p>
          </div>

          {/* All Depreciations Table */}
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
                      Rs.{depreciation.previousValue?.toFixed(2) || '0.00'}
                    </td>
                    <td className="px-6 py-4 text-sm text-red-600 font-medium">
                      -Rs.{depreciation.depreciatedAmount?.toFixed(2) || '0.00'}
                    </td>
                    <td className="px-6 py-4 text-sm text-green-600 font-medium">
                      Rs.{depreciation.newValue?.toFixed(2) || '0.00'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {depreciation.appliedDate ? new Date(depreciation.appliedDate).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="px-6 py-4 space-x-2">
                      <button
                        onClick={() => handleViewDetails(depreciation)}
                        className="text-indigo-600 hover:text-indigo-900 text-sm"
                      >
                        View
                      </button>
                      {canRemoveDepreciation(depreciation) && (
                        <button
                          onClick={() => handleRemoveDepreciation(depreciation.depreciationId)}
                          className="text-red-600 hover:text-red-900 text-sm"
                          disabled={processing}
                        >
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {(!Array.isArray(filteredDepreciations) || filteredDepreciations.length === 0) && (
              <div className="text-center py-12">
                <p className="text-gray-500 text-lg">No depreciation records found</p>
                <p className="text-gray-400 mt-2">
                  {(!Array.isArray(depreciations) || depreciations.length === 0) 
                    ? 'No depreciation has been applied yet. Depreciation is automatically applied when assets are created/approved.' 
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

export default AssetDepreciation;
// src/pages/departmentHead/DepartmentAssets.jsx
import React, { useState, useEffect, useContext, useCallback } from 'react';
import { AuthContext } from '../../context/AuthContext';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { assetService } from '../../services/assetService';
import { categoryService } from '../../services/categoryService';
import { locationService } from '../../services/locationService';
import { formatAssetCode } from '../../utils/formatting';
import { toast } from 'react-toastify';

// Icon components for QR Code
const QrCodeIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h1m-6 0v1m-6-1h1M5 12h14M5 5h14v14H5V5z" />
  </svg>
);

const DownloadIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
  </svg>
);

const DepartmentAssets = () => {
  const { user } = useContext(AuthContext);
  const [assets, setAssets] = useState([]);
  const [filteredAssets, setFilteredAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [showModal, setShowModal] = useState(false);
  
  // QR Code states
  const [qrCodeData, setQrCodeData] = useState(null);
  const [generatingQR, setGeneratingQR] = useState(false);
  const [downloadingQR, setDownloadingQR] = useState(false);
  const [qrError, setQrError] = useState('');
  
  // Reference data states
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [locationFilter, setLocationFilter] = useState('All');

  // Status options for filter
  const statusOptions = ['All', 'Active', 'Pending', 'Approved', 'Rejected', 'Maintenance', 'Disposed'];

  useEffect(() => {
    fetchAllData();
  }, []);

  useEffect(() => {
    filterAssets();
  }, [assets, searchTerm, statusFilter, categoryFilter, locationFilter]);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchDepartmentAssets(),
        fetchCategories(),
        fetchLocations()
      ]);
    } catch (err) {
      setError('Failed to load data');
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartmentAssets = async () => {
    try {
      const response = await assetService.getDepartmentAssets();
      
      // Handle response structure
      let assetsData = [];
      if (response.data && Array.isArray(response.data)) {
        assetsData = response.data;
      } else if (response.data && Array.isArray(response.data.data)) {
        assetsData = response.data.data;
      } else if (response.data && response.data.success && Array.isArray(response.data.data)) {
        assetsData = response.data.data;
      } else {
        throw new Error('Failed to parse department assets data');
      }
      
      setAssets(assetsData);
      
    } catch (err) {
      console.error('Error fetching department assets:', err);
      
      // If the endpoint doesn't exist yet, show appropriate message
      if (err.response?.status === 404 || err.response?.status === 500) {
        setError('Department assets endpoint not available yet. Please contact administrator.');
      } else {
        setError('Failed to fetch department assets: ' + (err.message || 'Unknown error'));
      }
      setAssets([]);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await categoryService.getCategories();
      setCategories(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error('Failed to fetch categories');
    }
  };

  const fetchLocations = async () => {
    try {
      const response = await locationService.getLocations();
      setLocations(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error('Failed to fetch locations');
    }
  };

  // QR Code Functions
  const generateQRCode = async (assetId) => {
    try {
      setGeneratingQR(true);
      setQrError('');
      const response = await assetService.generateQRCode(assetId);
      
      // Fetch the QR code data after generation
      await fetchQRCodeData(assetId);
      toast.success('QR Code generated successfully!');
      
    } catch (err) {
      const errorMsg = 'Failed to generate QR code';
      setQrError(errorMsg);
      console.error('QR generation error:', err);
      toast.error(errorMsg);
    } finally {
      setGeneratingQR(false);
    }
  };

  const fetchQRCodeData = async (assetId) => {
    try {
      const response = await assetService.getQRCode(assetId);
      setQrCodeData(response.data);
    } catch (err) {
      console.error('QR fetch error:', err);
      setQrCodeData(null);
    }
  };

  const downloadQRCode = async (assetId) => {
    try {
      setDownloadingQR(true);
      const response = await assetService.downloadQRCode(assetId);
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `AssetQR_${assetId}.png`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      toast.success('QR Code downloaded successfully!');
    } catch (err) {
      const errorMsg = 'Failed to download QR code';
      setQrError(errorMsg);
      console.error('QR download error:', err);
      toast.error(errorMsg);
    } finally {
      setDownloadingQR(false);
    }
  };

  const handleModalClose = () => {
    setShowModal(false);
    setSelectedAsset(null);
    setQrCodeData(null);
    setQrError('');
  };

  const handleViewDetails = async (asset) => {
    const enrichedAsset = getEnrichedAsset(asset);
    setSelectedAsset(enrichedAsset);
    setShowModal(true);
    
    // Auto-fetch QR code if it exists
    try {
      await fetchQRCodeData(asset.assetId);
    } catch (err) {
      console.log('No QR code exists yet for this asset');
    }
  };

  const handleRefresh = () => {
    fetchAllData();
    toast.info('Refreshing department assets...');
  };

  const filterAssets = useCallback(() => {
    if (!Array.isArray(assets)) {
      setFilteredAssets([]);
      return;
    }

    let result = assets;

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(asset => 
        (asset.assetName && asset.assetName.toLowerCase().includes(term)) ||
        (asset.assetCode && asset.assetCode.toLowerCase().includes(term)) ||
        (asset.formattedAssetCode && asset.formattedAssetCode.toLowerCase().includes(term)) ||
        (asset.serialNumber && asset.serialNumber.toLowerCase().includes(term)) ||
        (asset.description && asset.description.toLowerCase().includes(term))
      );
    }

    // Status filter
    if (statusFilter !== 'All') {
      result = result.filter(asset => asset.status === statusFilter);
    }

    // Category filter
    if (categoryFilter !== 'All') {
      result = result.filter(asset => {
        const categoryName = asset.categoryName || 'N/A';
        return categoryName.toLowerCase() === categoryFilter.toLowerCase();
      });
    }

    // Location filter
    if (locationFilter !== 'All') {
      result = result.filter(asset => {
        const locationName = asset.locationName || 'N/A';
        return locationName === locationFilter;
      });
    }

    setFilteredAssets(result);
  }, [assets, searchTerm, statusFilter, categoryFilter, locationFilter]);

  const getEnrichedAsset = (asset) => {
    return {
      ...asset,
      formattedAssetCode: asset.formattedAssetCode || formatAssetCode(asset.assetCode),
      category: { name: asset.categoryName || 'N/A' },
      department: { name: asset.departmentName || 'N/A' },
      vendor: { name: asset.vendorName || 'N/A' },
      location: { name: asset.locationName || 'N/A' }
    };
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Active':
      case 'Approved':
        return 'bg-green-100 text-green-800';
      case 'Pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'Rejected':
        return 'bg-red-100 text-red-800';
      case 'Maintenance':
        return 'bg-purple-100 text-purple-800';
      case 'Disposed':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Get filter options from reference data
  const categoryOptions = ['All', ...categories.map(cat => cat.name).filter(Boolean)];
  const locationOptions = ['All', ...locations.map(loc => loc.name).filter(Boolean)];

  // Calculate department statistics
  const departmentStats = {
    total: assets.length,
    active: assets.filter(a => a.status === 'Active' || a.status === 'Approved').length,
    pending: assets.filter(a => a.status === 'Pending').length,
    maintenance: assets.filter(a => a.status === 'Maintenance').length,
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="container mx-auto px-4 py-4">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Department Assets</h1>
          <p className="text-gray-600">
            Assets from {user?.departmentName || 'your department'}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-sm text-gray-500">Department Head</p>
            <p className="text-sm font-medium">{user?.departmentName || 'Your Department'}</p>
          </div>
          <Button 
            onClick={handleRefresh}
            variant="outline"
            className="flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {/* Department Summary */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
        <h3 className="text-lg font-semibold text-blue-800 mb-2">Department Overview</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-blue-600">{departmentStats.total}</p>
            <p className="text-sm text-blue-800">Total Assets</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-green-600">{departmentStats.active}</p>
            <p className="text-sm text-blue-800">Active Assets</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-yellow-600">{departmentStats.pending}</p>
            <p className="text-sm text-blue-800">Pending Assets</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-purple-600">{departmentStats.maintenance}</p>
            <p className="text-sm text-blue-800">Under Maintenance</p>
          </div>
        </div>
      </div>

      {/* Filters Section */}
      <div className="bg-white shadow-md rounded p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Filters</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Input
            label="Search"
            placeholder="Search department assets..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          
          <Select
            label="Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={statusOptions.map(option => ({ value: option, label: option }))}
          />
          
          <Select
            label="Category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            options={categoryOptions.map(cat => ({ value: cat, label: cat }))}
          />
          
          <Select
            label="Location"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            options={locationOptions.map(loc => ({ value: loc, label: loc }))}
          />
        </div>
        
        <div className="flex justify-between items-center mt-4">
          <p className="text-sm text-gray-600">
            {filteredAssets.length} of {assets.length} assets match your filters
          </p>
          <Button 
            variant="outline" 
            onClick={() => {
              setSearchTerm('');
              setStatusFilter('All');
              setCategoryFilter('All');
              setLocationFilter('All');
            }}
          >
            Clear Filters
          </Button>
        </div>
      </div>

      {/* Assets Table */}
      <div className="bg-white shadow-md rounded overflow-hidden">
        {Array.isArray(assets) && assets.length > 0 ? (
          <>
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Asset Code
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Name & Serial
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Location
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
                {filteredAssets.map((asset) => {
                  const enrichedAsset = getEnrichedAsset(asset);
                  return (
                    <tr key={asset.assetId} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {enrichedAsset.formattedAssetCode || 'N/A'}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-bold text-gray-900">{enrichedAsset.assetName || 'N/A'}</div>
                        <div className="text-xs text-gray-500">{enrichedAsset.serialNumber || 'No serial'}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {enrichedAsset.category?.name || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {enrichedAsset.location?.name || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(enrichedAsset.status)}`}>
                          {enrichedAsset.status || 'Unknown'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => handleViewDetails(asset)}
                          className="text-indigo-600 hover:text-indigo-900 font-medium"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            
            {filteredAssets.length === 0 && (
              <div className="text-center py-8">
                <p className="text-gray-500">No assets found matching your criteria</p>
                <p className="text-sm text-gray-400 mt-1">Try adjusting your filters</p>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <div className="text-gray-400 text-6xl mb-4">🏢</div>
            <p className="text-gray-500 text-lg mb-2">No assets in your department</p>
            <p className="text-gray-400 text-sm">
              There are currently no assets assigned to {user?.departmentName || 'your department'}.
            </p>
            <p className="text-gray-400 text-sm mt-1">
              Assets will appear here once they are assigned to your department.
            </p>
          </div>
        )}
      </div>

      {/* Asset Details Modal with QR Code */}
      <Modal
        isOpen={showModal}
        onClose={handleModalClose}
        title="Asset Details"
        size="lg"
      >
        {selectedAsset && (
          <div className="space-y-6">
            {/* Asset Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold text-gray-700">Asset Code:</h4>
                <p className="mb-2 text-gray-900">{selectedAsset.formattedAssetCode || selectedAsset.assetCode || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-700">Name:</h4>
                <p className="mb-2 text-gray-900">{selectedAsset.assetName || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-700">Serial Number:</h4>
                <p className="mb-2 text-gray-900">{selectedAsset.serialNumber || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-700">Status:</h4>
                <p className="mb-2">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(selectedAsset.status)}`}>
                    {selectedAsset.status || 'Unknown'}
                  </span>
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-700">Category:</h4>
                <p className="mb-2 text-gray-900">{selectedAsset.category?.name || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-700">Department:</h4>
                <p className="mb-2 text-gray-900">{selectedAsset.department?.name || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-700">Vendor:</h4>
                <p className="mb-2 text-gray-900">{selectedAsset.vendor?.name || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-700">Location:</h4>
                <p className="mb-2 text-gray-900">{selectedAsset.location?.name || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-700">Purchase Cost:</h4>
                <p className="mb-2 text-gray-900">${selectedAsset.purchaseCost?.toLocaleString() || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-700">Purchase Date:</h4>
                <p className="mb-2 text-gray-900">{selectedAsset.purchaseDate ? new Date(selectedAsset.purchaseDate).toLocaleDateString() : 'N/A'}</p>
              </div>
              <div className="col-span-2">
                <h4 className="font-semibold text-gray-700">Description:</h4>
                <p className="mb-2 text-gray-900">{selectedAsset.description || 'No description available'}</p>
              </div>
            </div>

            {/* QR Code Section */}
            <div className="border-t pt-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-semibold">QR Code Identification</h4>
                <div className="flex gap-2">
                  <Button
                    onClick={() => generateQRCode(selectedAsset.assetId)}
                    disabled={generatingQR}
                    size="sm"
                    variant="outline"
                    className="flex items-center gap-2"
                  >
                    {generatingQR ? (
                      <>
                        <LoadingSpinner size="sm" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <QrCodeIcon className="w-4 h-4" />
                        Generate QR
                      </>
                    )}
                  </Button>
                  
                  <Button
                    onClick={() => downloadQRCode(selectedAsset.assetId)}
                    disabled={downloadingQR || !qrCodeData}
                    size="sm"
                    variant="outline"
                    className="flex items-center gap-2"
                  >
                    {downloadingQR ? (
                      <>
                        <LoadingSpinner size="sm" />
                        Downloading...
                      </>
                    ) : (
                      <>
                        <DownloadIcon className="w-4 h-4" />
                        Download
                      </>
                    )}
                  </Button>
                </div>
              </div>
              
              {qrError && (
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 text-sm">
                  {qrError}
                </div>
              )}

              <div className="flex flex-col md:flex-row gap-6 items-start">
                {/* QR Code Image */}
                {qrCodeData?.qrCodeBase64 ? (
                  <div className="flex-shrink-0">
                    <img 
                      src={`data:image/png;base64,${qrCodeData.qrCodeBase64}`}
                      alt={`QR Code for ${selectedAsset.assetName}`}
                      className="w-32 h-32 border rounded-lg shadow-sm"
                    />
                    <p className="text-xs text-gray-500 mt-2 text-center">
                      Generated: {new Date(qrCodeData.generatedDate).toLocaleDateString()}
                    </p>
                  </div>
                ) : (
                  <div className="w-32 h-32 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center text-gray-400">
                    No QR Code
                  </div>
                )}

                {/* QR Code Info */}
                <div className="flex-grow">
                  {qrCodeData && (
                    <div className="text-sm text-gray-600 space-y-2">
                      <p><strong>QR Code ID:</strong> {qrCodeData.qrCodeId}</p>
                      <p><strong>Asset ID:</strong> {qrCodeData.assetId}</p>
                      <p><strong>Generated:</strong> {new Date(qrCodeData.generatedDate).toLocaleString()}</p>
                    </div>
                  )}
                  {!qrCodeData && (
                    <div className="text-sm text-gray-500">
                      <p>No QR code generated for this asset yet.</p>
                      <p className="mt-1">Click "Generate QR" to create a QR code for this asset.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DepartmentAssets;
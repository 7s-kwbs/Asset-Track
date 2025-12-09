// src/pages/admin/Assets.jsx
import { useState, useEffect, useContext, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { assetService } from '../../services/assetService';
import { userService } from '../../services/userService';
import { categoryService } from '../../services/categoryService';
import { departmentService } from '../../services/departmentService';
import { vendorService } from '../../services/vendorService';
import { locationService } from '../../services/locationService';
import { formatAssetCode } from '../../utils/formatting';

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

const Assets = () => {
  const { user } = useContext(AuthContext);
  const [assets, setAssets] = useState([]);
  const [filteredAssets, setFilteredAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [approvalAction, setApprovalAction] = useState('');
  
  // QR Code states
  const [qrCodeData, setQrCodeData] = useState(null);
  const [generatingQR, setGeneratingQR] = useState(false);
  const [downloadingQR, setDownloadingQR] = useState(false);
  const [qrError, setQrError] = useState('');
  
  // Reference data states
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [locations, setLocations] = useState([]);
  const [users, setUsers] = useState([]);

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [locationFilter, setLocationFilter] = useState('All');

  // Status options for filter (Approved, Rejected, Pending only)
  const statusOptions = ['All', 'Approved', 'Rejected', 'Pending'];

  useEffect(() => {
    fetchAllData();
  }, []);

  useEffect(() => {
    filterAssets();
  }, [assets, searchTerm, statusFilter, categoryFilter, departmentFilter, locationFilter]);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchAssets(),
        fetchCategories(),
        fetchDepartments(),
        fetchVendors(),
        fetchLocations(),
        fetchUsers()
      ]);
    } catch (err) {
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const fetchAssets = async () => {
    try {
      const response = await assetService.getAssets();
      
      // Handle different response structures
      if (Array.isArray(response.data)) {
        setAssets(response.data);
      } else if (response.data && Array.isArray(response.data.assets)) {
        setAssets(response.data.assets);
      } else if (response.data && Array.isArray(response.data.items)) {
        setAssets(response.data.items);
      } else if (response.data && Array.isArray(response.data.data)) {
        setAssets(response.data.data);
      } else {
        console.error('Unexpected API response structure:', response.data);
        setError('Failed to parse assets data');
        setAssets([]);
      }
    } catch (err) {
      console.error('Error fetching assets:', err);
      setError('Failed to fetch assets');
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

  const fetchDepartments = async () => {
    try {
      const response = await departmentService.getDepartments();
      setDepartments(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error('Failed to fetch departments');
    }
  };

  const fetchVendors = async () => {
    try {
      const response = await vendorService.getVendors();
      setVendors(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error('Failed to fetch vendors');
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

  const fetchUsers = async () => {
    try {
      const response = await userService.getUsers();
      setUsers(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error('Failed to fetch users');
    }
  };

  // QR Code Functions
  const generateQRCode = async (assetId) => {
    try {
      setGeneratingQR(true);
      setQrError('');
      const response = await assetService.generateQRCode(assetId);
      console.log('✅ QR Code generated:', response);
      
      // Fetch the QR code data after generation
      await fetchQRCodeData(assetId);
      
    } catch (err) {
      setQrError('Failed to generate QR code');
      console.error('❌ QR generation error:', err);
    } finally {
      setGeneratingQR(false);
    }
  };

  const fetchQRCodeData = async (assetId) => {
    try {
      const response = await assetService.getQRCode(assetId);
      setQrCodeData(response.data);
      console.log('✅ QR Code data fetched:', response.data);
    } catch (err) {
      console.error('❌ QR fetch error:', err);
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
      
      console.log('✅ QR Code downloaded');
    } catch (err) {
      setQrError('Failed to download QR code');
      console.error('❌ QR download error:', err);
    } finally {
      setDownloadingQR(false);
    }
  };

  const handleModalClose = () => {
    setShowModal(false);
    setQrCodeData(null);
    setQrError('');
  };

  const handleViewDetails = async (asset) => {
    console.log('👀 Viewing asset details:', asset);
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

  // Helper function to get name from ID (for SQL Server integer IDs)
  const getNameFromId = (id, dataArray) => {
    if (!id && id !== 0) return 'N/A';
    
    // Convert to number if it's a string
    const numericId = typeof id === 'string' ? parseInt(id, 10) : id;
    
    if (isNaN(numericId)) return 'N/A';
    
    const item = dataArray.find(item => item.id === numericId);
    return item ? item.name : 'N/A';
  };

  const filterAssets = useCallback(() => {
    console.log("Filter start: ",assets);
    if (!Array.isArray(assets)) {
      setFilteredAssets([]);
      return;
    }

    console.log("array check ends")

    let result = assets;

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(asset => 
        (asset.assetName && asset.assetName.toLowerCase().includes(term)) ||
        (asset.assetCode && asset.assetCode.toLowerCase().includes(term)) ||
        (asset.formattedAssetCode && asset.formattedAssetCode.toLowerCase().includes(term)) || // Search formatted code too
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
        const categoryName = asset.categoryName || 
                           getNameFromId(asset.assetCategoryId, categories);
        return categoryName.toLowerCase() === categoryFilter.toLowerCase();
      });
    }

    // Department filter
    if (departmentFilter !== 'All') {
      result = result.filter(asset => {
        const departmentName = asset.departmentName || 
                             getNameFromId(asset.departmentId, departments);
        return departmentName === departmentFilter;
      });
    }

    // Location filter
    if (locationFilter !== 'All') {
      result = result.filter(asset => {
        const locationName = asset.locationName || 
                           getNameFromId(asset.locationId, locations);
        return locationName === locationFilter;
      });
    }

    console.log(result)

    setFilteredAssets(result);
  }, [assets, searchTerm, statusFilter, categoryFilter, departmentFilter, locationFilter, categories, departments, locations]);

  // Get enriched asset data with resolved references
  const getEnrichedAsset = (asset) => {
    return {
      ...asset,
      // Use formattedAssetCode if available, otherwise format the assetCode
      formattedAssetCode: asset.formattedAssetCode || formatAssetCode(asset.assetCode),
      // Use the direct field names from API response
      category: { name: asset.categoryName || 'N/A' },
      department: { name: asset.departmentName || 'N/A' },
      vendor: { name: asset.vendorName || 'N/A' },
      location: { name: asset.locationName || 'N/A' }
    };
  };

  const handleApproveAction = (asset, action) => {
  setSelectedAsset(asset); // This should have asset.assetId property
  setApprovalAction(action);
  setShowApproveModal(true);
};

  // Add console.log to debug the issue
const confirmApproveAction = async () => {
  try {
    setApproving(true);
    console.log('Approving asset with ID:', selectedAsset.assetId);
    console.log('Action:', approvalAction);
    
    await assetService.approveAsset(selectedAsset.assetId, approvalAction);
    setSuccess(`Asset ${approvalAction === 'approve' ? 'approved' : 'rejected'} successfully`);
    
    // Refresh the assets list
    await fetchAssets();
    
    setShowApproveModal(false);
    setTimeout(() => setSuccess(''), 3000);
  } catch (err) {
    console.error('Approval error:', err);
    setError(`Failed to ${approvalAction} asset: ${err.response?.data?.message || err.message}`);
  } finally {
    setApproving(false);
  }
};

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Approved':
        return 'bg-green-100 text-green-800';
      case 'Pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'Rejected':
        return 'bg-red-100 text-red-800';
      case 'Assigned':
        return 'bg-blue-100 text-blue-800';
      case 'Under Maintenance':
        return 'bg-purple-100 text-purple-800';
      case 'Disposed':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getActionButtons = (asset) => {
    if (asset.status === 'Pending') {
      return (
        <div className="flex space-x-2">
          <button
            onClick={() => handleApproveAction(asset, 'approve')}
            className="text-green-600 hover:text-green-900 font-medium"
          >
            Approve
          </button>
          <button
            onClick={() => handleApproveAction(asset, 'reject')}
            className="text-red-600 hover:text-red-900 font-medium"
          >
            Reject
          </button>
          <button
            onClick={() => handleViewDetails(asset)}
            className="text-indigo-600 hover:text-indigo-900"
          >
            View
          </button>
        </div>
      );
    }
    
    return (
      <button
        onClick={() => handleViewDetails(asset)}
        className="text-indigo-600 hover:text-indigo-900"
      >
        View
      </button>
    );
  };

  // Get filter options from reference data
  const categoryOptions = ['All', ...categories.map(cat => cat.name).filter(Boolean)];
  const departmentOptions = ['All', ...departments.map(dept => dept.name).filter(Boolean)];
  const locationOptions = ['All', ...locations.map(loc => loc.name).filter(Boolean)];

  if (loading) return <LoadingSpinner />;

  return (
    <div className="container mx-auto px-4 py-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">All Assets</h1>
        <div className="flex space-x-4">
          <Button>Export</Button>
          <Link to="/admin/assets/register">
            <Button>Register New Asset</Button>
          </Link>
        </div>
      </div>

      {/* Quick Navigation to Other Asset Modules */}
      <div className="bg-blue-50 p-4 rounded-lg mb-6">
        <h2 className="text-lg font-semibold mb-3">Asset Management Modules</h2>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/assets/assignment">
            <Button variant="outline" size="sm">Asset Assignment</Button>
          </Link>
          <Link to="/admin/assets/transfer">
            <Button variant="outline" size="sm">Asset Transfer</Button>
          </Link>
          <Link to="/admin/assets/maintenance">
            <Button variant="outline" size="sm">Maintenance</Button>
          </Link>
          <Link to="/admin/assets/disposal">
            <Button variant="outline" size="sm">Disposal</Button>
          </Link>
          <Link to="/admin/assets/depreciation">
            <Button variant="outline" size="sm">Depreciation</Button>
          </Link>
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

      {/* Filters Section */}
      <div className="bg-white shadow-md rounded p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Filters</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <Input
            label="Search"
            placeholder="Search by name, code, or serial number"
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
            label="Department"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            options={departmentOptions.map(dept => ({ value: dept, label: dept }))}
          />
          
          <Select
            label="Location"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            options={locationOptions.map(loc => ({ value: loc, label: loc }))}
          />
        </div>
        
        <div className="flex justify-end mt-4">
          <Button 
            variant="outline" 
            onClick={() => {
              setSearchTerm('');
              setStatusFilter('All');
              setCategoryFilter('All');
              setDepartmentFilter('All');
              setLocationFilter('All');
            }}
          >
            Clear Filters
          </Button>
        </div>
      </div>

      {/* Results Count */}
      <div className="mb-4">
        <p className="text-gray-600">
          Showing {filteredAssets.length} of {assets.length} assets
        </p>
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
                    Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Department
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
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-bold text-gray-900">{enrichedAsset.assetName || 'N/A'}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {enrichedAsset.category?.name || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {enrichedAsset.department?.name || 'N/A'}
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
                        {getActionButtons(asset)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            
            {filteredAssets.length === 0 && (
              <div className="text-center py-8">
                <p className="text-gray-500">No assets found matching your criteria</p>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No assets found</p>
            <p className="text-gray-400 mt-2">Register your first asset to get started</p>
            <Link to="/admin/assets/register" className="mt-4 inline-block">
              <Button>Register New Asset</Button>
            </Link>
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
                <h4 className="font-semibold">Asset Code:</h4>
                <p className="mb-2">{selectedAsset.formattedAssetCode || selectedAsset.assetCode || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold">Name:</h4>
                <p className="mb-2">{selectedAsset.assetName || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold">Serial Number:</h4>
                <p className="mb-2">{selectedAsset.serialNumber || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold">Purchase Cost:</h4>
                <p className="mb-2">${selectedAsset.purchaseCost || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold">Purchase Date:</h4>
                <p className="mb-2">{selectedAsset.purchaseDate ? new Date(selectedAsset.purchaseDate).toLocaleDateString() : 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold">Status:</h4>
                <p className="mb-2">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(selectedAsset.status)}`}>
                    {selectedAsset.status || 'Unknown'}
                  </span>
                </p>
              </div>
              <div>
                <h4 className="font-semibold">Category:</h4>
                <p className="mb-2">{selectedAsset.category?.name || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold">Department:</h4>
                <p className="mb-2">{selectedAsset.department?.name || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold">Vendor:</h4>
                <p className="mb-2">{selectedAsset.vendor?.name || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold">Location:</h4>
                <p className="mb-2">{selectedAsset.location?.name || 'N/A'}</p>
              </div>
              <div className="col-span-2">
                <h4 className="font-semibold">Description:</h4>
                <p className="mb-2">{selectedAsset.description || 'No description available'}</p>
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
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Approval Confirmation Modal */}
      <Modal
        isOpen={showApproveModal}
        onClose={() => setShowApproveModal(false)}
        title={`${approvalAction === 'approve' ? 'Approve' : 'Reject'} Asset`}
      >
        {selectedAsset && (
          <div>
            <p className="mb-4">
              Are you sure you want to {approvalAction} the asset <strong>{selectedAsset.assetName}</strong> ({selectedAsset.formattedAssetCode || selectedAsset.assetCode})?
            </p>
            <div className="flex justify-end space-x-4">
              <Button 
                variant="outline" 
                onClick={() => setShowApproveModal(false)}
                disabled={approving}
              >
                Cancel
              </Button>
              <Button 
                variant={approvalAction === 'approve' ? 'primary' : 'danger'}
                onClick={confirmApproveAction}
                disabled={approving}
              >
                {approving ? 'Processing...' : `${approvalAction === 'approve' ? 'Approve' : 'Reject'}`}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Assets;
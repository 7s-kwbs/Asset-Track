// src/pages/staff/StaffMyAssets.jsx
import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { assetService } from '../../services/assetService';
import { categoryService } from '../../services/categoryService';
import { departmentService } from '../../services/departmentService';
import { vendorService } from '../../services/vendorService';
import { locationService } from '../../services/locationService';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { formatAssetCode } from '../../utils/formatting';

const StaffMyAssets = () => {
  const { user } = useContext(AuthContext);
  const [assets, setAssets] = useState([]);
  const [filteredAssets, setFilteredAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [showModal, setShowModal] = useState(false);
  
  // Reference data states
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [locations, setLocations] = useState([]);

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [locationFilter, setLocationFilter] = useState('All');

  // Status options for filter
  const statusOptions = ['All', 'Active', 'Pending', 'Approved', 'Rejected', 'Maintenance', 'Disposed'];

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
        fetchMyAssets(),
        fetchCategories(),
        fetchDepartments(),
        fetchVendors(),
        fetchLocations()
      ]);
    } catch (err) {
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const fetchMyAssets = async () => {
    try {
      console.log("Current user ID:", user.userId);
      console.log("Current username:", user.username);
      
      try {
        // Try the dedicated API endpoint first
        const response = await assetService.getMyAssets();
        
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
          throw new Error('Failed to parse my assets data');
        }
      } catch (apiError) {
        console.log("Direct assigned assets API not available, falling back to filtering all assets");
        
        // Fallback: Get all assets and filter by current user
        const allAssetsResponse = await assetService.getAssets();
        let allAssets = [];
        
        // Handle different response structures for all assets
        if (Array.isArray(allAssetsResponse.data)) {
          allAssets = allAssetsResponse.data;
        } else if (allAssetsResponse.data && Array.isArray(allAssetsResponse.data.assets)) {
          allAssets = allAssetsResponse.data.assets;
        } else if (allAssetsResponse.data && Array.isArray(allAssetsResponse.data.items)) {
          allAssets = allAssetsResponse.data.items;
        } else if (allAssetsResponse.data && Array.isArray(allAssetsResponse.data.data)) {
          allAssets = allAssetsResponse.data.data;
        }
        
        console.log("All assets response:", allAssetsResponse);
        console.log("All assets raw:", allAssets);
        
        // Debug asset structure
        debugAssetStructure(allAssets);
        
        // Filter assets where requestedBy matches current username
        const myAssets = allAssets.filter(asset => {
          console.log(`Checking asset: ${asset.assetName}, requestedBy: ${asset.requestedBy}, current user: ${user.username}`);
          return asset.requestedBy && asset.requestedBy.toLowerCase() === user.username.toLowerCase();
        });
        
        console.log("My assets after filtering:", myAssets);
        setAssets(myAssets);
      }
    } catch (err) {
      console.error('Error fetching my assets:', err);
      setError('Failed to fetch your assets');
      setAssets([]);
    }
  };

  // Add this function to debug asset structure
  const debugAssetStructure = (assets) => {
    if (assets && assets.length > 0) {
      console.log("=== ASSET STRUCTURE ANALYSIS ===");
      const sampleAsset = assets[0];
      console.log("Sample asset fields:", Object.keys(sampleAsset));
      
      // Check for user-related fields
      const userFields = Object.keys(sampleAsset).filter(key => 
        key.toLowerCase().includes('user') || 
        key.toLowerCase().includes('requested') ||
        key.toLowerCase().includes('by')
      );
      
      console.log("User-related fields:", userFields);
      
      // Log values of user-related fields for first few assets
      assets.slice(0, 3).forEach((asset, index) => {
        console.log(`Asset ${index + 1}: ${asset.assetName}`);
        userFields.forEach(field => {
          if (asset[field]) {
            console.log(`  ${field}:`, asset[field]);
          }
        });
      });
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

  const filterAssets = () => {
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

    // Department filter
    if (departmentFilter !== 'All') {
      result = result.filter(asset => {
        const departmentName = asset.departmentName || 'N/A';
        return departmentName === departmentFilter;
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
  };

  const handleViewDetails = (asset) => {
    const enrichedAsset = getEnrichedAsset(asset);
    setSelectedAsset(enrichedAsset);
    setShowModal(true);
  };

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
  const departmentOptions = ['All', ...departments.map(dept => dept.name).filter(Boolean)];
  const locationOptions = ['All', ...locations.map(loc => loc.name).filter(Boolean)];

  if (loading) return <LoadingSpinner />;

  return (
    <div className="container mx-auto px-4 py-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">My Assets</h1>
        <p className="text-gray-600">Assets requested by you</p>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {/* Filters Section */}
      <div className="bg-white shadow-md rounded p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Filters</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <Input
            label="Search"
            placeholder="Search my assets..."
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
          Showing {filteredAssets.length} of {assets.length} assets assigned to you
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
                        <div className="text-xs text-gray-500">{enrichedAsset.serialNumber || 'N/A'}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {enrichedAsset.category?.name || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {enrichedAsset.department?.name || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(enrichedAsset.status)}`}>
                          {enrichedAsset.status || 'Unknown'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => handleViewDetails(asset)}
                          className="text-indigo-600 hover:text-indigo-900"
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
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg mb-4">No assets assigned to you</p>
            <p className="text-gray-400 text-sm">
              You haven't requested any assets yet, or we couldn't identify your assigned assets.
            </p>
            <p className="text-gray-400 text-sm mt-2">
              Check console for detailed debugging information.
            </p>
          </div>
        )}
      </div>

      {/* Asset Details Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Asset Details"
        size="lg"
      >
        {selectedAsset && (
          <div className="space-y-6">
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
              <div>
                <h4 className="font-semibold">Purchase Cost:</h4>
                <p className="mb-2">${selectedAsset.purchaseCost || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold">Purchase Date:</h4>
                <p className="mb-2">{selectedAsset.purchaseDate ? new Date(selectedAsset.purchaseDate).toLocaleDateString() : 'N/A'}</p>
              </div>
              <div className="col-span-2">
                <h4 className="font-semibold">Description:</h4>
                <p className="mb-2">{selectedAsset.description || 'No description available'}</p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default StaffMyAssets;
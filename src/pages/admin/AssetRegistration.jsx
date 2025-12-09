// src/pages/admin/AssetRegistration.jsx
import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import ToggleSwitch from '../../components/ui/ToggleSwitch';
import { assetService } from '../../services/assetService';
import { categoryService } from '../../services/categoryService';
import { departmentService } from '../../services/departmentService';
import { locationService } from '../../services/locationService';
import { vendorService } from '../../services/vendorService';
import { formatAssetCode } from '../../utils/formatting';

const AssetRegistration = () => {
  const { user } = useContext(AuthContext);
  
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [formData, setFormData] = useState({
    assetName: '',
    description: '',
    assetCategoryId: '',
    departmentId: '',
    vendorId: '',
    locationId: '',
    serialNumberPrefix: '',
    purchaseDate: '',
    purchaseCost: '',
    quantity: 1
  });
  
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [locations, setLocations] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [assetCodePreview, setAssetCodePreview] = useState('Select a category first');
  const [bulkResult, setBulkResult] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [catsResponse, deptsResponse, locsResponse, vendsResponse] = await Promise.all([
          categoryService.getCategories(),
          departmentService.getDepartments(),
          locationService.getLocations(),
          vendorService.getVendors()
        ]);
        
        // Handle different API response structures
        const extractData = (response) => {
          if (Array.isArray(response.data)) return response.data;
          else if (response.data && Array.isArray(response.data.data)) return response.data.data;
          else if (response.data && response.data.data && Array.isArray(response.data.data.items)) return response.data.data.items;
          else if (response.data && Array.isArray(response.data.items)) return response.data.items;
          else if (response.data && typeof response.data === 'object') {
            if (response.data.title || response.data.status) return [];
            for (const key in response.data) {
              if (Array.isArray(response.data[key])) return response.data[key];
            }
            return [];
          }
          return [];
        };

        const catsData = extractData(catsResponse);
        const deptsData = extractData(deptsResponse);
        const locsData = extractData(locsResponse);
        const vendsData = extractData(vendsResponse);

        setCategories(Array.isArray(catsData) ? catsData : []);
        setDepartments(Array.isArray(deptsData) ? deptsData : []);
        setLocations(Array.isArray(locsData) ? locsData : []);
        setVendors(Array.isArray(vendsData) ? vendsData : []);
        
      } catch (err) {
        console.error('Error loading data:', err);
        setError('Failed to load required data. Please try again later.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  useEffect(() => {
    const updateAssetCodePreview = async () => {
      if (formData.assetCategoryId) {
        try {
          const response = await categoryService.generateAssetCode(formData.assetCategoryId);
          if (response.data && response.data.assetCode) {
            // Format the asset code with 3-digit padding
            const formattedCode = formatAssetCode(response.data.assetCode);
            setAssetCodePreview(formattedCode);
          } else {
            setAssetCodePreview('Auto-generated');
          }
        } catch (err) {
          console.log('Could not preview asset code:', err);
          setAssetCodePreview('Auto-generated');
        }
      } else {
        setAssetCodePreview('Select a category first');
      }
    };

    updateAssetCodePreview();
  }, [formData.assetCategoryId, categories]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSingleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const requiredFields = ['assetName', 'serialNumberPrefix', 'departmentId', 'assetCategoryId', 'vendorId', 'locationId', 'purchaseDate', 'purchaseCost'];
      const missingFields = requiredFields.filter(field => !formData[field]);

      if (missingFields.length > 0) {
        setError(`Missing required fields: ${missingFields.join(', ')}`);
        setLoading(false);
        return;
      }

      const submissionData = {
        assetName: formData.assetName,
        description: formData.description,
        serialNumber: formData.serialNumberPrefix,
        purchaseDate: formData.purchaseDate ? new Date(formData.purchaseDate).toISOString() : '',
        departmentId: Number(formData.departmentId),
        assetCategoryId: Number(formData.assetCategoryId),
        vendorId: Number(formData.vendorId),
        locationId: Number(formData.locationId),
        purchaseCost: Number(formData.purchaseCost)
      };
      
      const response = await assetService.createAsset(submissionData);
      
      setSuccess('Asset registered successfully!');
      setShowModal(true);
      
      // Reset form
      setFormData({
        assetName: '',
        description: '',
        assetCategoryId: '',
        departmentId: '',
        vendorId: '',
        locationId: '',
        serialNumberPrefix: '',
        purchaseDate: '',
        purchaseCost: '',
        quantity: 1
      });
      setAssetCodePreview('Select a category first');
    } catch (err) {
      console.error('Error creating asset:', err);
      
      if (err.response?.data?.errors) {
        const validationErrors = Object.entries(err.response.data.errors)
          .map(([field, errors]) => `${field}: ${errors.join(', ')}`)
          .join('\n');
        setError(`Validation errors:\n${validationErrors}`);
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else {
        setError('Failed to register asset. Please check all fields and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBulkSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const requiredFields = ['assetName', 'serialNumberPrefix', 'departmentId', 'assetCategoryId', 'vendorId', 'locationId', 'purchaseDate', 'purchaseCost', 'quantity'];
      const missingFields = requiredFields.filter(field => !formData[field]);

      if (missingFields.length > 0) {
        setError(`Missing required fields: ${missingFields.join(', ')}`);
        setLoading(false);
        return;
      }

      if (formData.quantity < 1) {
        setError('Quantity must be at least 1');
        setLoading(false);
        return;
      }

      const submissionData = {
        assetName: formData.assetName,
        description: formData.description,
        serialNumberPrefix: formData.serialNumberPrefix,
        purchaseDate: formData.purchaseDate ? new Date(formData.purchaseDate).toISOString() : '',
        departmentId: Number(formData.departmentId),
        assetCategoryId: Number(formData.assetCategoryId),
        vendorId: Number(formData.vendorId),
        locationId: Number(formData.locationId),
        purchaseCost: Number(formData.purchaseCost),
        quantity: Number(formData.quantity)
      };
      
      const response = await assetService.createAssetsBulk(submissionData);
      
      setBulkResult(response.data.data);
      setSuccess(response.data.message || 'Assets registered successfully!');
      setShowModal(true);
      
      // Reset form
      setFormData({
        assetName: '',
        description: '',
        assetCategoryId: '',
        departmentId: '',
        vendorId: '',
        locationId: '',
        serialNumberPrefix: '',
        purchaseDate: '',
        purchaseCost: '',
        quantity: 1
      });
      setAssetCodePreview('Select a category first');
    } catch (err) {
      console.error('Error creating assets in bulk:', err);
      
      if (err.response?.data?.errors) {
        const validationErrors = Object.entries(err.response.data.errors)
          .map(([field, errors]) => `${field}: ${errors.join(', ')}`)
          .join('\n');
        setError(`Validation errors:\n${validationErrors}`);
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else {
        setError('Failed to register assets. Please check all fields and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = isBulkMode ? handleBulkSubmit : handleSingleSubmit;

  if (loading) return <LoadingSpinner />;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Asset Registration</h1>
        <ToggleSwitch 
          isOn={isBulkMode} 
          handleToggle={() => setIsBulkMode(!isBulkMode)}
          onLabel="Bulk Registration"
          offLabel="Single Registration"
        />
      </div>
      
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 whitespace-pre-line">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white shadow-md rounded px-8 pt-6 pb-8 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Input
            label="Asset Name"
            name="assetName"
            value={formData.assetName}
            onChange={handleChange}
            required
          />
          
          <Input
            label="Asset Code"
            value={assetCodePreview}
            readOnly={true}
            helperText="Auto-generated based on category selection (3-digit format)"
          />
          
          <Input
            label="Serial Number Prefix"
            name="serialNumberPrefix"
            value={formData.serialNumberPrefix}
            onChange={handleChange}
            required
            helperText={isBulkMode ? "Will be used as prefix (e.g., CHAIR-001, CHAIR-002)" : "The serial number for this asset"}
          />
          
          {isBulkMode && (
            <Input
              label="Quantity"
              name="quantity"
              type="number"
              value={formData.quantity}
              onChange={handleChange}
              required
              min="1"
              max="1000"
              helperText="Number of assets to create with these details"
            />
          )}
          
          <Input
            label="Purchase Cost"
            name="purchaseCost"
            type="number"
            value={formData.purchaseCost}
            onChange={handleChange}
            required
            step="0.01"
            min="0"
          />
          
          <Input
            label="Purchase Date"
            name="purchaseDate"
            type="date"
            value={formData.purchaseDate}
            onChange={handleChange}
            required
          />
          
          {/* Category dropdown */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Category *
            </label>
            <select
              name="assetCategoryId"
              value={formData.assetCategoryId}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Category</option>
              {categories.map(cat => (
                <option 
                  key={cat.assetCategoryId || cat.id || cat.AssetCategoryId} 
                  value={cat.assetCategoryId || cat.id || cat.AssetCategoryId}
                >
                  {cat.name} {cat.alias ? `(${cat.alias})` : ''}
                </option>
              ))}
            </select>
          </div>
          
          {/* Department dropdown */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Department *
            </label>
            <select
              name="departmentId"
              value={formData.departmentId}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Department</option>
              {departments.map(dept => (
                <option 
                  key={dept.departmentId || dept.id || dept.DepartmentId} 
                  value={dept.departmentId || dept.id || dept.DepartmentId}
                >
                  {dept.name}
                </option>
              ))}
            </select>
          </div>
          
          {/* Vendor dropdown */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Vendor *
            </label>
            <select
              name="vendorId"
              value={formData.vendorId}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Vendor</option>
              {vendors.map(vendor => (
                <option 
                  key={vendor.vendorId || vendor.id || vendor.VendorId} 
                  value={vendor.vendorId || vendor.id || vendor.VendorId}
                >
                  {vendor.vendorName || vendor.name}
                </option>
              ))}
            </select>
          </div>

          {/* Location dropdown */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Location *
            </label>
            <select
              name="locationId"
              value={formData.locationId}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Location</option>
              {locations.map(loc => (
                <option 
                  key={loc.locationId || loc.id || loc.LocationId} 
                  value={loc.locationId || loc.id || loc.LocationId}
                >
                  {loc.locationName || loc.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        
        <div className="mt-6">
          <Input
            label="Description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            multiline
            rows={3}
            placeholder="Enter asset description"
          />
        </div>
        
        <div className="flex items-center justify-between mt-8">
          <Button 
            type="submit" 
            disabled={loading || categories.length === 0}
            title={categories.length === 0 ? "Cannot register asset without categories" : ""}
          >
            {loading 
              ? (isBulkMode ? 'Registering Assets...' : 'Registering...') 
              : (isBulkMode ? 'Register Assets' : 'Register Asset')}
          </Button>
        </div>
      </form>
      
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={isBulkMode ? "Bulk Registration Results" : "Success"}
        size={isBulkMode ? "lg" : "md"}
      >
        {isBulkMode && bulkResult ? (
          <div className="space-y-4">
            <div className={`p-3 rounded-md ${bulkResult.success ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
              <p className="font-semibold">{bulkResult.message}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-50 p-3 rounded-md">
                <p className="text-sm font-medium">Total Processed</p>
                <p className="text-2xl font-bold">{bulkResult.totalProcessed}</p>
              </div>
              <div className="bg-green-50 p-3 rounded-md">
                <p className="text-sm font-medium">Successful</p>
                <p className="text-2xl font-bold text-green-600">{bulkResult.successful}</p>
              </div>
              <div className="bg-red-50 p-3 rounded-md">
                <p className="text-sm font-medium">Failed</p>
                <p className="text-2xl font-bold text-red-600">{bulkResult.failed}</p>
              </div>
            </div>
            
            {bulkResult.errors && bulkResult.errors.length > 0 && (
              <div>
                <p className="font-medium mb-2">Errors:</p>
                <div className="max-h-40 overflow-y-auto">
                  {bulkResult.errors.map((error, index) => (
                    <p key={index} className="text-sm text-red-600 py-1 border-b border-gray-200">
                      {error}
                    </p>
                  ))}
                </div>
              </div>
            )}
            
            <div className="flex justify-end mt-4">
              <Button onClick={() => setShowModal(false)}>Close</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-green-600">{success}</p>
            <p className="text-sm text-gray-600">
              The asset has been successfully registered and is now pending approval.
            </p>
            <Button onClick={() => setShowModal(false)}>OK</Button>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AssetRegistration;
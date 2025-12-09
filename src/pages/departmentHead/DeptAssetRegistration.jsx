import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import ToggleSwitch from '../../components/ui/ToggleSwitch';
import { assetService } from '../../services/assetService';
import { categoryService } from '../../services/categoryService';
import { locationService } from '../../services/locationService';
import { vendorService } from '../../services/vendorService';

const DeptAssetRegistration = () => {
  const { user } = useContext(AuthContext);
  
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [formData, setFormData] = useState({
    assetName: '',
    description: '',
    assetCategoryId: '',
    vendorId: '',
    locationId: '',
    serialNumberPrefix: '',
    purchaseDate: '',
    purchaseCost: '',
    quantity: 1
  });
  
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [assetCodePreview, setAssetCodePreview] = useState('Select a category first');
  const [bulkResult, setBulkResult] = useState(null);
  const [departmentInfo, setDepartmentInfo] = useState({ id: null, name: 'Not assigned' });

  // Debug user object to see what properties are available
  useEffect(() => {
    console.log("User object:", user);
    if (user) {
      console.log("All user properties:", Object.keys(user));
      
      // Check for department information in various possible locations
      let deptId = null;
      let deptName = 'Not assigned';
      
      // Try direct properties first
      if (user.departmentId) {
        deptId = user.departmentId;
        deptName = user.departmentName || `ID: ${user.departmentId}`;
      } 
      else if (user.departmentID) {
        deptId = user.departmentID;
        deptName = user.departmentName || `ID: ${user.departmentID}`;
      }
      else if (user.deptId) {
        deptId = user.deptId;
        deptName = user.deptName || `ID: ${user.deptId}`;
      }
      else if (user.deptID) {
        deptId = user.deptID;
        deptName = user.deptName || `ID: ${user.deptID}`;
      }
      // Check for nested department object
      else if (user.department && typeof user.department === 'object') {
        deptId = user.department.departmentId || user.department.id;
        deptName = user.department.name || user.department.departmentName || `ID: ${deptId}`;
      }
      // Check for department in user claims or other nested structures
      else if (user.claims) {
        const deptClaim = user.claims.find(claim => 
          claim.type && (claim.type.includes('department') || claim.type.includes('dept'))
        );
        if (deptClaim) {
          deptId = deptClaim.value;
          deptName = `ID: ${deptClaim.value}`;
        }
      }
      
      console.log("Found department info:", { id: deptId, name: deptName });
      setDepartmentInfo({ id: deptId, name: deptName });
    }
  }, [user]);

  // Fetch categories, vendors, and locations
  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch categories
      const catsResponse = await categoryService.getCategories();
      const catsData = Array.isArray(catsResponse.data) ? catsResponse.data : 
                      (catsResponse.data && Array.isArray(catsResponse.data.data)) ? catsResponse.data.data : [];
      setCategories(catsData);

      // Fetch vendors
      const vendsResponse = await vendorService.getVendors();
      const vendsData = Array.isArray(vendsResponse.data) ? vendsResponse.data : 
                       (vendsResponse.data && Array.isArray(vendsResponse.data.data)) ? vendsResponse.data.data : [];
      setVendors(vendsData);

      // Fetch locations
      const locsResponse = await locationService.getLocations();
      const locsData = Array.isArray(locsResponse.data) ? locsResponse.data : 
                      (locsResponse.data && Array.isArray(locsResponse.data.data)) ? locsResponse.data.data : [];
      setLocations(locsData);

    } catch (error) {
      console.error('Error fetching data:', error);
      setError('Failed to load required data. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const updateAssetCodePreview = async () => {
      if (formData.assetCategoryId) {
        try {
          const response = await categoryService.generateAssetCode(formData.assetCategoryId);
          if (response.data && response.data.assetCode) {
            setAssetCodePreview(response.data.assetCode);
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
    setSubmitting(true);
    setError('');

    try {
      const requiredFields = ['assetName', 'assetCategoryId', 'purchaseCost'];
      const missingFields = requiredFields.filter(field => !formData[field]);

      if (missingFields.length > 0) {
        setError(`Missing required fields: ${missingFields.join(', ')}`);
        setSubmitting(false);
        return;
      }

      // Use the department ID from the user object
      if (!departmentInfo.id) {
        setError('Cannot determine your department. Please contact administrator.');
        setSubmitting(false);
        return;
      }

      const submissionData = {
        assetName: formData.assetName,
        description: formData.description,
        serialNumber: formData.serialNumberPrefix || null,
        purchaseDate: formData.purchaseDate ? new Date(formData.purchaseDate).toISOString() : null,
        assetCategoryId: Number(formData.assetCategoryId),
        vendorId: formData.vendorId ? Number(formData.vendorId) : null,
        locationId: formData.locationId ? Number(formData.locationId) : null,
        purchaseCost: Number(formData.purchaseCost),
        departmentId: departmentInfo.id // Use the department ID from user object
      };
      
      const response = await assetService.createAsset(submissionData);
      
      if (response.data && response.data.success) {
        setSuccess('Asset registered successfully!');
        setShowModal(true);
        // Reset form
        setFormData({
          assetName: '',
          description: '',
          assetCategoryId: '',
          vendorId: '',
          locationId: '',
          serialNumberPrefix: '',
          purchaseDate: '',
          purchaseCost: '',
          quantity: 1
        });
        setAssetCodePreview('Select a category first');
      } else {
        throw new Error(response.data?.message || 'Failed to register asset');
      }
    } catch (error) {
      setError(error.message || 'Error registering asset');
      console.error('Error registering asset:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBulkSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    
    try {
      const requiredFields = ['assetName', 'assetCategoryId', 'purchaseCost', 'quantity'];
      const missingFields = requiredFields.filter(field => !formData[field]);

      if (missingFields.length > 0) {
        setError(`Missing required fields: ${missingFields.join(', ')}`);
        setSubmitting(false);
        return;
      }

      if (formData.quantity < 1) {
        setError('Quantity must be at least 1');
        setSubmitting(false);
        return;
      }

      // Use the department ID from the user object
      if (!departmentInfo.id) {
        setError('Cannot determine your department. Please contact administrator.');
        setSubmitting(false);
        return;
      }

      const submissionData = {
        assetName: formData.assetName,
        description: formData.description,
        serialNumberPrefix: formData.serialNumberPrefix || '',
        purchaseDate: formData.purchaseDate ? new Date(formData.purchaseDate).toISOString() : null,
        assetCategoryId: Number(formData.assetCategoryId),
        vendorId: formData.vendorId ? Number(formData.vendorId) : null,
        locationId: formData.locationId ? Number(formData.locationId) : null,
        purchaseCost: Number(formData.purchaseCost),
        quantity: Number(formData.quantity),
        departmentId: departmentInfo.id // Use the department ID from user object
      };
      
      const response = await assetService.createAssetsBulk(submissionData);
      
      if (response.data && response.data.success) {
        setBulkResult(response.data.data);
        setSuccess(response.data.message || 'Assets registered successfully!');
        setShowModal(true);
        // Reset form
        setFormData({
          assetName: '',
          description: '',
          assetCategoryId: '',
          vendorId: '',
          locationId: '',
          serialNumberPrefix: '',
          purchaseDate: '',
          purchaseCost: '',
          quantity: 1
        });
        setAssetCodePreview('Select a category first');
      } else {
        throw new Error(response.data?.message || 'Failed to register assets');
      }
    } catch (error) {
      setError(error.message || 'Error registering assets');
      console.error('Error registering assets in bulk:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = isBulkMode ? handleBulkSubmit : handleSingleSubmit;

  if (loading) {
    return <LoadingSpinner />;
  }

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
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}
      
      <div className="bg-white shadow-md rounded px-8 pt-6 pb-8 mb-4">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">
          {isBulkMode ? 'Bulk Register Assets' : 'Register New Asset'}
          <span className="text-sm font-normal text-blue-600 ml-2">
            {departmentInfo.id 
              ? `(Department: ${departmentInfo.name})`
              : '(Department: Not assigned)'}
          </span>
        </h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Asset Name *</label>
              <input
                type="text"
                name="assetName"
                value={formData.assetName}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter asset name"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Asset Code</label>
              <input
                type="text"
                value={assetCodePreview}
                readOnly
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
              />
              <p className="text-xs text-gray-500 mt-1">Auto-generated based on category</p>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {isBulkMode ? 'Serial Number Prefix' : 'Serial Number'}
              </label>
              <input
                type="text"
                name="serialNumberPrefix"
                value={formData.serialNumberPrefix}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder={isBulkMode ? "e.g., CHAIR (optional)" : "Enter serial number (optional)"}
              />
              {isBulkMode && (
                <p className="text-xs text-gray-500 mt-1">
                  Optional prefix for serial numbers (e.g., CHAIR-001, CHAIR-002)
                </p>
              )}
            </div>
            
            {isBulkMode && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Quantity *</label>
                <input
                  type="number"
                  name="quantity"
                  value={formData.quantity}
                  onChange={handleChange}
                  required
                  min="1"
                  max="100"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">Number of assets to create</p>
              </div>
            )}
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Purchase Date</label>
              <input
                type="date"
                name="purchaseDate"
                value={formData.purchaseDate}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Purchase Cost ($) *</label>
              <input
                type="number"
                step="0.01"
                name="purchaseCost"
                value={formData.purchaseCost}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0.00"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
              <select
                name="assetCategoryId"
                value={formData.assetCategoryId}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select Category</option>
                {categories.map(category => (
                  <option key={category.assetCategoryId || category.id} value={category.assetCategoryId || category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vendor</label>
              <select
                name="vendorId"
                value={formData.vendorId}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select Vendor</option>
                {vendors.map(vendor => (
                  <option key={vendor.vendorId || vendor.id} value={vendor.vendorId || vendor.id}>
                    {vendor.vendorName || vendor.name}
                  </option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
              <select
                name="locationId"
                value={formData.locationId}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select Location</option>
                {locations.map(location => (
                  <option key={location.locationId || location.id} value={location.locationId || location.id}>
                    {location.locationName || location.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter asset description (optional)"
            />
          </div>
          
          <div className="flex items-center justify-between mt-8">
            <Button 
              type="submit" 
              disabled={submitting || !departmentInfo.id}
              title={!departmentInfo.id ? "You need to be assigned to a department to register assets" : ""}
            >
              {submitting 
                ? (isBulkMode ? 'Registering Assets...' : 'Registering...') 
                : (isBulkMode ? 'Register Assets' : 'Register Asset')}
            </Button>
          </div>
        </form>
      </div>
      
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

export default DeptAssetRegistration;
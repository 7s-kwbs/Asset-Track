// src/pages/staff/StaffAssetRegistration.jsx
import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { assetService } from '../../services/assetService';
import { categoryService } from '../../services/categoryService';
import { departmentService } from '../../services/departmentService';
import { locationService } from '../../services/locationService';
import { vendorService } from '../../services/vendorService';
import { formatAssetCode } from '../../utils/formatting';

const StaffAssetRegistration = () => {
  const { user } = useContext(AuthContext);
  
  const [formData, setFormData] = useState({
    assetName: '',
    description: '',
    assetCategoryId: '',
    departmentId: '',
    vendorId: '',
    locationId: '',
    serialNumber: '',
    purchaseDate: '',
    purchaseCost: '',
    condition: 'New'
  });
  
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [locations, setLocations] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [assetCodePreview, setAssetCodePreview] = useState('Select a category first');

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    
    try {
      const requiredFields = ['assetName', 'assetCategoryId', 'departmentId', 'vendorId', 'locationId', 'purchaseCost'];
      const missingFields = requiredFields.filter(field => !formData[field]);

      if (missingFields.length > 0) {
        setError(`Missing required fields: ${missingFields.join(', ')}`);
        setSubmitting(false);
        return;
      }

      const submissionData = {
        assetName: formData.assetName,
        description: formData.description,
        serialNumber: formData.serialNumber,
        purchaseDate: formData.purchaseDate ? new Date(formData.purchaseDate).toISOString() : '',
        assetCategoryId: Number(formData.assetCategoryId),
        departmentId: Number(formData.departmentId),
        vendorId: Number(formData.vendorId),
        locationId: Number(formData.locationId),
        purchaseCost: Number(formData.purchaseCost),
        condition: formData.condition
      };
      
      const response = await assetService.createAsset(submissionData);
      
      setSuccess('Asset registration request submitted successfully! It will be reviewed by the department head.');
      setShowModal(true);
      
      // Reset form
      setFormData({
        assetName: '',
        description: '',
        assetCategoryId: '',
        departmentId: '',
        vendorId: '',
        locationId: '',
        serialNumber: '',
        purchaseDate: '',
        purchaseCost: '',
        condition: 'New'
      });
      setAssetCodePreview('Select a category first');
      
    } catch (err) {
      console.error('Error creating asset request:', err);
      
      if (err.response?.data?.errors) {
        const validationErrors = Object.entries(err.response.data.errors)
          .map(([field, errors]) => `${field}: ${errors.join(', ')}`)
          .join('\n');
        setError(`Validation errors:\n${validationErrors}`);
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else {
        setError('Failed to submit asset request. Please check all fields and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Asset Registration Request</h1>
      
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
            label="Asset Code Preview"
            value={assetCodePreview}
            readOnly={true}
            helperText="Auto-generated based on category selection (3-digit format)"
          />
          
          <Input
            label="Serial Number"
            name="serialNumber"
            value={formData.serialNumber}
            onChange={handleChange}
            helperText="The serial number for this asset (if known)"
          />
          
          <Input
            label="Estimated Cost ($)"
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
          />
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Condition
            </label>
            <select
              name="condition"
              value={formData.condition}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="New">New</option>
              <option value="Used">Used</option>
              <option value="Refurbished">Refurbished</option>
              <option value="Damaged">Damaged</option>
            </select>
          </div>
          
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
              Preferred Vendor *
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
              Preferred Location *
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
            placeholder="Describe the asset and its intended use"
          />
        </div>
        
        <div className="flex items-center justify-between mt-8">
          <Button 
            type="submit" 
            disabled={submitting || categories.length === 0}
            title={categories.length === 0 ? "Cannot submit request without categories" : ""}
          >
            {submitting ? 'Submitting Request...' : 'Submit Request'}
          </Button>
        </div>
      </form>
      
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Request Submitted"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-green-600">{success}</p>
          <p className="text-sm text-gray-600">
            Your asset request has been submitted and is now pending approval.
            You will be notified once it has been reviewed by the department head.
          </p>
          <Button onClick={() => setShowModal(false)}>OK</Button>
        </div>
      </Modal>
    </div>
  );
};

export default StaffAssetRegistration;
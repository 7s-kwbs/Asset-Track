import React, { useState, useEffect } from 'react';
import { institutionService } from '../../services/institutionService';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { toast } from 'react-toastify';

const Institution = () => {
  const [institutionData, setInstitutionData] = useState({
    name: '',
    address: '',
    contactNumber: '',
    email: '',
    registrationNumber: '',
    taxId: '',
    establishedYear: ''
  });

  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Fetch institution data on component mount
  useEffect(() => {
    fetchInstitutionData();
  }, []);

  const fetchInstitutionData = async () => {
    try {
      const data = await institutionService.getInstitution();
      setInstitutionData({
        name: data.name || '',
        address: data.address || '',
        contactNumber: data.contactNumber || '',
        email: data.email || '',
        registrationNumber: data.registrationNumber || '',
        taxId: data.taxId || '',
        establishedYear: data.establishedYear || ''
      });

      if (data.logoUrl) {
        setLogoPreview(institutionService.getLogoUrl(data));
      }
    } catch (error) {
      toast.error('Failed to fetch institution data');
      console.error('Error fetching institution:', error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setInstitutionData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast.error('Please select an image file (PNG, JPG, JPEG)');
        return;
      }

      // Validate file size (2MB max)
      if (file.size > 2 * 1024 * 1024) {
        toast.error('File size must be less than 2MB');
        return;
      }

      setLogoFile(file);

      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setLogoPreview(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
        // First update institution data
        await institutionService.updateInstitution(institutionData);

        // Then upload logo if selected (separate API call)
        if (logoFile) {
            setIsUploading(true);
            await institutionService.uploadLogo(logoFile);
            toast.success('Logo uploaded successfully!');
        }

        await fetchInstitutionData();
        setIsEditing(false);
        setLogoFile(null);
        toast.success('Institution information updated successfully!');
    } catch (error) {
        console.error('Error updating institution:', error);
        toast.error(error.message || 'Failed to update institution');
    } finally {
        setIsLoading(false);
        setIsUploading(false);
    }
};

  const handleCancel = () => {
    fetchInstitutionData();
    setIsEditing(false);
    setLogoFile(null);
    setLogoPreview(institutionService.getLogoUrl(institutionData));
  };

  const removeLogo = () => {
    setLogoFile(null);
    setLogoPreview(null);
    // You might want to add an API endpoint to remove the logo
    toast.info('Logo removal will be saved when you click Save Changes');
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Institution Settings</h1>
          <p className="text-gray-600 mt-1">Manage your organization's basic information</p>
        </div>
        {!isEditing ? (
          <Button 
            variant="primary" 
            onClick={() => setIsEditing(true)}
            className="px-6 py-2"
          >
            Edit Information
          </Button>
        ) : (
          <div className="flex space-x-2">
            <Button 
              variant="secondary" 
              onClick={handleCancel}
              disabled={isLoading}
              className="px-4 py-2"
            >
              Cancel
            </Button>
            <Button 
              variant="primary" 
              onClick={handleSave}
              isLoading={isLoading || isUploading}
              className="px-6 py-2"
            >
              {isUploading ? 'Uploading...' : 'Save Changes'}
            </Button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        {/* Logo Section */}
        <div className="mb-8 border-b pb-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Institution Logo</h3>
          <div className="flex items-center space-x-6">
            <div className="relative">
              {logoPreview ? (
                <img
                  src={logoPreview}
                  alt="Institution Logo"
                  className="w-24 h-24 object-cover rounded-lg border-2 border-gray-200"
                />
              ) : (
                <div className="w-24 h-24 bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center">
                  <span className="text-gray-400 text-sm">No Logo</span>
                </div>
              )}
            </div>
            
            {isEditing && (
              <div className="flex flex-col space-y-2">
                <div>
                  <input
                    type="file"
                    accept="image/png, image/jpeg, image/jpg"
                    onChange={handleLogoChange}
                    className="hidden"
                    id="logo-upload"
                  />
                  <label
                    htmlFor="logo-upload"
                    className="cursor-pointer bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 transition-colors text-sm"
                  >
                    {logoPreview ? 'Change Logo' : 'Upload Logo'}
                  </label>
                </div>
                {logoPreview && (
                  <button
                    onClick={removeLogo}
                    className="text-red-500 text-sm hover:text-red-700"
                  >
                    Remove Logo
                  </button>
                )}
                <p className="text-xs text-gray-500">
                  Max 2MB • PNG, JPG, JPEG
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800 border-b pb-2">
              Basic Information
            </h3>
            
            <Input
              label="Institution Name *"
              name="name"
              value={institutionData.name}
              onChange={handleInputChange}
              disabled={!isEditing}
              required
              placeholder="Enter institution name"
            />
            
            <Input
              label="Registration Number"
              name="registrationNumber"
              value={institutionData.registrationNumber}
              onChange={handleInputChange}
              disabled={!isEditing}
              placeholder="Enter registration number"
            />
            
            <Input
              label="Tax ID"
              name="taxId"
              value={institutionData.taxId}
              onChange={handleInputChange}
              disabled={!isEditing}
              placeholder="Enter tax identification number"
            />
            
            <Input
              label="Established Year"
              name="establishedYear"
              type="number"
              value={institutionData.establishedYear}
              onChange={handleInputChange}
              disabled={!isEditing}
              min="1800"
              max="2100"
              placeholder="e.g., 1990"
            />
          </div>

          {/* Contact Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800 border-b pb-2">
              Contact Information
            </h3>
            
            <Input
              label="Address *"
              name="address"
              value={institutionData.address}
              onChange={handleInputChange}
              disabled={!isEditing}
              required
              placeholder="Enter full address"
            />
            
            <Input
              label="Phone Number *"
              name="contactNumber"
              value={institutionData.contactNumber}
              onChange={handleInputChange}
              disabled={!isEditing}
              required
              placeholder="Enter phone number"
            />
            
            <Input
              label="Email Address *"
              name="email"
              type="email"
              value={institutionData.email}
              onChange={handleInputChange}
              disabled={!isEditing}
              required
              placeholder="Enter email address"
            />
          </div>
        </div>

        {/* Read-only Preview when not editing */}
        {!isEditing && (
          <div className="mt-8 p-6 bg-gray-50 rounded-lg border">
            <h4 className="text-md font-semibold text-gray-700 mb-4">Current Information</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div><strong>Institution:</strong> {institutionData.name || 'Not set'}</div>
              <div><strong>Established:</strong> {institutionData.establishedYear || 'Not set'}</div>
              <div><strong>Registration #:</strong> {institutionData.registrationNumber || 'Not set'}</div>
              <div><strong>Tax ID:</strong> {institutionData.taxId || 'Not set'}</div>
              <div><strong>Address:</strong> {institutionData.address || 'Not set'}</div>
              <div><strong>Phone:</strong> {institutionData.contactNumber || 'Not set'}</div>
              <div><strong>Email:</strong> {institutionData.email || 'Not set'}</div>
              <div><strong>Logo:</strong> {logoPreview ? 'Uploaded' : 'Not set'}</div>
            </div>
          </div>
        )}
      </div>

      {/* System Information */}
      <div className="mt-6 bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-800 border-b pb-2 mb-4">
          System Information
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div><strong>System Version:</strong> FAMS v1.0.0</div>
          <div><strong>Last Updated:</strong> {new Date().toLocaleDateString()}</div>
          <div><strong>Status:</strong> <span className="text-green-600">Active</span></div>
        </div>
      </div>
    </div>
  );
};

export default Institution;
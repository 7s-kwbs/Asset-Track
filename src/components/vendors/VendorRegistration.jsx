// src/components/vendors/VendorRegistration.jsx
import React, { useState } from 'react';
import Input from '../ui/Input';
import Button from '../ui/Button';
import { vendorService } from '../../services/vendorService';
import { toast } from 'react-toastify';

const VendorRegistration = ({ onVendorCreated }) => {
  const [formData, setFormData] = useState({
    vendorName: '',
    contactPerson: '',
    phoneNumber: '',
    email: '',
    address: ''
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.vendorName.trim()) newErrors.vendorName = 'Vendor name is required';
    if (!formData.contactPerson.trim()) newErrors.contactPerson = 'Contact person is required';
    if (!formData.phoneNumber.trim()) newErrors.phoneNumber = 'Phone number is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Email is invalid';
    if (!formData.address.trim()) newErrors.address = 'Address is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      const response = await vendorService.createVendor(formData);
      toast.success('Vendor registered successfully!');
      
      // Reset form
      setFormData({
        vendorName: '',
        contactPerson: '',
        phoneNumber: '',
        email: '',
        address: ''
      });
      
      // Notify parent component
      if (onVendorCreated) {
        onVendorCreated(response.data);
      }
    } catch (error) {
      toast.error(error.userMessage || 'Failed to register vendor');
      console.error('Error registering vendor:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-xl font-semibold text-gray-800 mb-6">Vendor Registration</h2>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Vendor Name"
            value={formData.vendorName}
            onChange={(e) => handleChange('vendorName', e.target.value)}
            error={errors.vendorName}
            placeholder="Enter vendor name"
            required
          />
          
          <Input
            label="Contact Person"
            value={formData.contactPerson}
            onChange={(e) => handleChange('contactPerson', e.target.value)}
            error={errors.contactPerson}
            placeholder="Enter contact person name"
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Phone Number"
            value={formData.phoneNumber}
            onChange={(e) => handleChange('phoneNumber', e.target.value)}
            error={errors.phoneNumber}
            placeholder="Enter phone number"
            required
          />
          
          <Input
            label="Email"
            type="email"
            value={formData.email}
            onChange={(e) => handleChange('email', e.target.value)}
            error={errors.email}
            placeholder="Enter email address"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Address <span className="text-red-500">*</span>
          </label>
          <textarea
            value={formData.address}
            onChange={(e) => handleChange('address', e.target.value)}
            placeholder="Enter vendor address"
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.address ? 'border-red-500' : 'border-gray-300'
            }`}
            rows={3}
            required
          />
          {errors.address && (
            <p className="text-red-500 text-xs mt-1">{errors.address}</p>
          )}
        </div>

        <div className="flex justify-end pt-4">
          <Button type="submit" loading={loading}>
            Register Vendor
          </Button>
        </div>
      </form>
    </div>
  );
};

export default VendorRegistration;
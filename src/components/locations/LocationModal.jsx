// src/components/locations/LocationModal.jsx
import React, { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';

const LocationModal = ({ isOpen, onClose, location, onSubmit, departments, isEditing }) => {
  const [formData, setFormData] = useState({
    departmentId: '',
    locationName: '',
    description: ''
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (location) {
      setFormData({
        departmentId: location.departmentId || '',
        locationName: location.locationName || '',
        description: location.description || ''
      });
    } else {
      setFormData({
        departmentId: '',
        locationName: '',
        description: ''
      });
    }
    setErrors({});
  }, [location, isOpen]);

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.departmentId) newErrors.departmentId = 'Department is required';
    if (!formData.locationName.trim()) newErrors.locationName = 'Location name is required';
    if (!formData.description.trim()) newErrors.description = 'Description is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateForm()) {
      onSubmit(formData);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEditing ? 'Edit Location' : 'Add Location'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Select
          label="Department"
          value={formData.departmentId}
          onChange={(e) => handleChange('departmentId', e.target.value)}
          error={errors.departmentId}
          options={departments.map(dept => ({ 
            value: dept.departmentId, 
            label: dept.name 
          }))}
          required
        />

        <Input
          label="Location Name"
          value={formData.locationName}
          onChange={(e) => handleChange('locationName', e.target.value)}
          error={errors.locationName}
          placeholder="Enter location name"
          required
        />

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Description <span className="text-red-500">*</span>
          </label>
          <textarea
            value={formData.description}
            onChange={(e) => handleChange('description', e.target.value)}
            placeholder="Enter location description"
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.description ? 'border-red-500' : 'border-gray-300'
            }`}
            rows={3}
            required
          />
          {errors.description && (
            <p className="text-red-500 text-xs mt-1">{errors.description}</p>
          )}
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">
            {isEditing ? 'Update Location' : 'Create Location'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default LocationModal;
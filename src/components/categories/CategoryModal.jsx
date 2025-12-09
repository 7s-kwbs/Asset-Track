// src/components/categories/CategoryModal.jsx
import React, { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Button from '../ui/Button';
import { categoryService } from '../../services/categoryService';

const CategoryModal = ({ isOpen, onClose, category, onSubmit, isEditing }) => {
  const [formData, setFormData] = useState({
    name: '',
    alias: '',
    description: '',
    depreciationCategory: 'B' // Default to Category B
  });
  const [errors, setErrors] = useState({});
  const [depreciationCategories, setDepreciationCategories] = useState([]);
  const [loadingDepreciation, setLoadingDepreciation] = useState(false);

  // Load depreciation categories when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchDepreciationCategories();
    }
  }, [isOpen]);

  // Reset form when category changes or modal opens
  useEffect(() => {
    if (category) {
      setFormData({
        name: category.name || '',
        alias: category.alias || '',
        description: category.description || '',
        depreciationCategory: category.depreciationCategory || 'B'
      });
    } else {
      setFormData({
        name: '',
        alias: '',
        description: '',
        depreciationCategory: 'B'
      });
    }
    setErrors({});
  }, [category, isOpen]);

  const fetchDepreciationCategories = async () => {
    try {
      setLoadingDepreciation(true);
      const response = await categoryService.getDepreciationCategories();
      
      // Handle different response structures
      let categoriesData = [];
      if (Array.isArray(response.data)) {
        categoriesData = response.data;
      } else if (response.data && Array.isArray(response.data.data)) {
        categoriesData = response.data.data;
      } else if (response.data && response.data.success && Array.isArray(response.data.data)) {
        categoriesData = response.data.data;
      }
      
      setDepreciationCategories(categoriesData);
    } catch (error) {
      console.error('Error fetching depreciation categories:', error);
      // Set default categories if API fails
      setDepreciationCategories([
        { category: 'B', rate: 25.0, description: 'Computers, office furniture and equipment' },
        { category: 'C', rate: 20.0, description: 'Automobiles, buses, minibuses' },
        { category: 'D', rate: 15.0, description: 'Construction and earth-moving equipment' }
      ]);
    } finally {
      setLoadingDepreciation(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }
    
    if (!formData.alias.trim()) {
      newErrors.alias = 'Alias is required';
    } else if (formData.alias.length > 5) {
      newErrors.alias = 'Alias must be 5 characters or less';
    } else if (!/^[A-Za-z]+$/.test(formData.alias)) {
      newErrors.alias = 'Alias can only contain letters';
    }
    
    if (!formData.depreciationCategory) {
      newErrors.depreciationCategory = 'Depreciation category is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    // Convert alias to uppercase before submitting
    const submitData = {
      ...formData,
      alias: formData.alias.toUpperCase(),
      // Note: depreciationRate is automatically set by backend based on depreciationCategory
    };
    
    onSubmit(submitData);
  };

  // Get the selected depreciation category details
  const selectedDepreciation = depreciationCategories.find(
    cat => cat.category === formData.depreciationCategory
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEditing ? 'Edit Category' : 'Add New Category'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Category Name"
          name="name"
          value={formData.name}
          onChange={handleChange}
          error={errors.name}
          required
        />
        
        <Input
          label="Alias"
          name="alias"
          value={formData.alias}
          onChange={handleChange}
          error={errors.alias}
          placeholder="e.g., CH for Chair"
          maxLength={5}
          required
          helperText="Short code used for asset numbering (max 5 letters, letters only)"
        />
        
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            Depreciation Category <span className="text-red-500">*</span>
          </label>
          
          {loadingDepreciation ? (
            <div className="text-sm text-gray-500">Loading depreciation categories...</div>
          ) : (
            <select
              name="depreciationCategory"
              value={formData.depreciationCategory}
              onChange={handleChange}
              className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.depreciationCategory ? 'border-red-300' : 'border-gray-300'
              }`}
            >
              <option value="">Select Depreciation Category</option>
              {depreciationCategories.map((cat) => (
                <option key={cat.category} value={cat.category}>
                  {cat.category} - {cat.description} ({cat.rate}%)
                </option>
              ))}
            </select>
          )}
          
          {errors.depreciationCategory && (
            <p className="text-sm text-red-600">{errors.depreciationCategory}</p>
          )}
          
          {selectedDepreciation && (
            <div className="text-sm text-green-600 bg-green-50 p-2 rounded-md">
              <strong>Auto-applied Depreciation Rate: {selectedDepreciation.rate}%</strong>
              <br />
              <span className="text-green-700">{selectedDepreciation.description}</span>
            </div>
          )}
        </div>
        
        <Input
          label="Description"
          name="description"
          value={formData.description}
          onChange={handleChange}
          type="textarea"
          rows={3}
          placeholder="Optional description of the category"
        />
        
        <div className="flex justify-end space-x-3 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">
            {isEditing ? 'Update Category' : 'Create Category'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default CategoryModal;
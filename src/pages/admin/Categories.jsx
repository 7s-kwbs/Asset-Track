// src/pages/admin/Categories.jsx
import React, { useState, useEffect } from 'react';
import CategoryTable from '../../components/categories/CategoryTable';
import CategoryModal from '../../components/categories/CategoryModal';
import Button from '../../components/ui/Button';
import { categoryService } from '../../services/categoryService';
import { toast } from 'react-toastify';

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      setApiError('');
      const response = await categoryService.getCategories();
      
      console.log('API Response:', response);
      
      // Check if response is HTML (indicating a 404 or server error)
      if (typeof response.data === 'string' && response.data.includes('<!DOCTYPE html>')) {
        console.error('API returned HTML instead of JSON');
        setApiError('Backend API is not available. Please check if the server is running.');
        setCategories([]);
        return;
      }
      
      // Handle different API response structures
      let categoriesData = [];
      
      if (Array.isArray(response.data)) {
        categoriesData = response.data;
      } else if (response.data && Array.isArray(response.data.data)) {
        categoriesData = response.data.data;
      } else if (response.data && response.data.success && Array.isArray(response.data.data)) {
        categoriesData = response.data.data;
      } else if (response.data && Array.isArray(response.data.items)) {
        categoriesData = response.data.items;
      } else {
        console.error('Unexpected API response structure:', response.data);
        setApiError('Unexpected response format from server');
        categoriesData = [];
      }
      
      setCategories(categoriesData);
    } catch (error) {
      console.error('Error fetching categories:', error);
      
      if (error.response?.status === 404) {
        setApiError('API endpoint not found. Please check the backend URL.');
      } else if (error.response?.status === 500) {
        setApiError('Server error. Please check if the backend is running.');
      } else {
        setApiError('Failed to fetch categories. Please check your connection.');
      }
      
      toast.error('Failed to fetch categories');
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCategory = async (categoryData) => {
    try {
      await categoryService.createCategory(categoryData);
      toast.success('Category created successfully!');
      setIsModalOpen(false);
      fetchCategories();
    } catch (error) {
      console.error('Error creating category:', error);
      
      if (error.response?.status === 404) {
        toast.error('Create endpoint not found. Check backend API.');
      } else if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error('Failed to create category. Check backend connection.');
      }
    }
  };

  const handleUpdateCategory = async (categoryData) => {
    try {
      await categoryService.updateCategory(editingCategory.assetCategoryId, categoryData);
      toast.success('Category updated successfully!');
      setIsModalOpen(false);
      setEditingCategory(null);
      fetchCategories();
    } catch (error) {
      console.error('Error updating category:', error);
      toast.error(error.response?.data?.message || 'Failed to update category');
    }
  };

  const handleDeleteCategory = async (categoryId) => {
    try {
      await categoryService.deleteCategory(categoryId);
      toast.success('Category deleted successfully!');
      fetchCategories();
    } catch (error) {
      console.error('Error deleting category:', error);
      toast.error(error.response?.data?.message || 'Failed to delete category');
    }
  };

  const handleEdit = (category) => {
    setEditingCategory(category);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingCategory(null);
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading categories...</div>;
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Asset Categories</h1>
          <p className="text-gray-600">Manage asset categories and classifications</p>
        </div>
        <Button 
          onClick={() => setIsModalOpen(true)}
          disabled={!!apiError}
          title={apiError ? "Cannot create category when API is unavailable" : ""}
        >
          Add New Category
        </Button>
      </div>

      {apiError && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
          <h3 className="font-bold mb-2">API Connection Error</h3>
          <p>{apiError}</p>
          <p className="text-sm mt-2">
            Please ensure your backend server is running on http://localhost:5000
          </p>
        </div>
      )}

      <CategoryTable
        categories={categories}
        onEdit={handleEdit}
        onDelete={handleDeleteCategory}
      />

      <CategoryModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        category={editingCategory}
        onSubmit={editingCategory ? handleUpdateCategory : handleCreateCategory}
        isEditing={!!editingCategory}
      />
    </div>
  );
};

export default Categories;
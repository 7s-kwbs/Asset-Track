// src/services/categoryService.js
import { categoryApi } from './api';

export const categoryService = {
  // Get all categories
  getCategories: () => categoryApi.getAllCategories(),
  
  // Get category by ID
  getCategory: (id) => categoryApi.getCategoryById(id),
  
  // Generate asset code (preview only - doesn't increment)
  generateAssetCode: (id) => categoryApi.generateAssetCode(id),
  
  // Reserve asset code (actual increment - for asset creation)
  reserveAssetCode: (id) => categoryApi.reserveAssetCode(id),
  
  // Create new category
  createCategory: (categoryData) => categoryApi.createCategory(categoryData),
  
  // Update category
  updateCategory: (id, categoryData) => categoryApi.updateCategory(id, categoryData),
  
  // Delete category
  deleteCategory: (id) => categoryApi.deleteCategory(id),
  
  // NEW: Get available depreciation categories
  getDepreciationCategories: () => categoryApi.getDepreciationCategories()
};
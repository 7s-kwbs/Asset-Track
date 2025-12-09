import api from './api';

export const institutionService = {
  // Get institution data
  getInstitution: async () => {
    try {
      const response = await api.get('/institution');
      return response.data;
    } catch (error) {
      console.error('Error fetching institution:', error);
      throw error;
    }
  },

  // Update institution data
  updateInstitution: async (data) => {
    try {
      const response = await api.put('/institution/update', data);
      return response.data;
    } catch (error) {
      console.error('Error updating institution:', error);
      throw error;
    }
  },

  // Upload logo
    // institutionService.js
    uploadLogo: async (file) => {
        try {
            const formData = new FormData();
            formData.append('file', file);
            
            const response = await api.post('/institution/upload-logo', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });
            return response.data;
        } catch (error) {
            console.error('Error uploading logo:', error);
            throw new Error(error.response?.data?.message || 'Logo upload failed');
        }
    },

  // Get logo URL
  getLogoUrl: (institution) => {
    if (institution?.logoUrl) {
      return `${api.defaults.baseURL}${institution.logoUrl}`;
    }
    return null;
  }
};
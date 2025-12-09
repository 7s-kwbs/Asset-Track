// src/services/locationService.js
import { locationApi } from './api';

export const locationService = {
  // Get all locations
  getLocations: () => locationApi.getAllLocations(),
  
  // Get location by ID
  getLocation: (id) => locationApi.getLocationById(id),
  
  // Create new location
  createLocation: (locationData) => locationApi.createLocation(locationData),
  
  // Update location
  updateLocation: (id, locationData) => locationApi.updateLocation(id, locationData),
  
  // Delete location
  deleteLocation: (id) => locationApi.deleteLocation(id)
};
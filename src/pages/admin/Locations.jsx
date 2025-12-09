// src/pages/admin/Locations.jsx
import React, { useState, useEffect } from 'react';
import LocationTable from '../../components/locations/LocationTable';
import LocationModal from '../../components/locations/LocationModal';
import Button from '../../components/ui/Button';
import { locationService } from '../../services/locationService';
import { departmentService } from '../../services/departmentService';
import { toast } from 'react-toastify';

const Locations = () => {
  const [locations, setLocations] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);

  useEffect(() => {
    fetchLocations();
    fetchDepartments();
  }, []);

  const fetchLocations = async () => {
    try {
      setLoading(true);
      const response = await locationService.getLocations();
      setLocations(response.data);
    } catch (error) {
      toast.error(error.userMessage || 'Failed to fetch locations');
      console.error('Error fetching locations:', error);
      setLocations([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      setDepartmentsLoading(true);
      const response = await departmentService.getDepartments();
      setDepartments(response.data);
    } catch (error) {
      toast.error(error.userMessage || 'Failed to fetch departments');
      console.error('Error fetching departments:', error);
      setDepartments([]);
    } finally {
      setDepartmentsLoading(false);
    }
  };

  const handleCreateLocation = async (locationData) => {
    try {
      await locationService.createLocation(locationData);
      toast.success('Location created successfully!');
      setIsModalOpen(false);
      fetchLocations();
    } catch (error) {
      toast.error(error.userMessage || 'Failed to create location');
      console.error('Error creating location:', error);
    }
  };

  const handleUpdateLocation = async (locationData) => {
    try {
      await locationService.updateLocation(editingLocation.locationId, locationData);
      toast.success('Location updated successfully!');
      setIsModalOpen(false);
      setEditingLocation(null);
      fetchLocations();
    } catch (error) {
      toast.error(error.userMessage || 'Failed to update location');
      console.error('Error updating location:', error);
    }
  };

  const handleDeleteLocation = async (locationId) => {
    try {
      await locationService.deleteLocation(locationId);
      toast.success('Location deleted successfully!');
      fetchLocations();
    } catch (error) {
      toast.error(error.userMessage || 'Failed to delete location');
      console.error('Error deleting location:', error);
    }
  };

  const handleEdit = (location) => {
    setEditingLocation(location);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingLocation(null);
  };

  if (loading || departmentsLoading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>;
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Locations Management</h1>
          <p className="text-gray-600">Manage physical locations and their departments</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)}>
          Add New Location
        </Button>
      </div>

      <LocationTable
        locations={locations}
        onEdit={handleEdit}
        onDelete={handleDeleteLocation}
      />

      <LocationModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        location={editingLocation}
        onSubmit={editingLocation ? handleUpdateLocation : handleCreateLocation}
        departments={departments}
        isEditing={!!editingLocation}
      />
    </div>
  );
};

export default Locations;
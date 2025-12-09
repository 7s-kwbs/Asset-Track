// src/pages/admin/Departments.jsx
import React, { useState, useEffect } from 'react';
import DepartmentTable from '../../components/departments/DepartmentTable';
import DepartmentModal from '../../components/departments/DepartmentModal';
import Button from '../../components/ui/Button';
import { departmentService } from '../../services/departmentService';
import { toast } from 'react-toastify';

const Departments = () => {
  const [departments, setDepartments] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    try {
      setLoading(true);
      const response = await departmentService.getDepartments();
      setDepartments(response.data);
    } catch (error) {
      toast.error(error.userMessage || 'Failed to fetch departments');
      console.error('Error fetching departments:', error);
      setDepartments([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDepartment = async (departmentData) => {
    try {
      await departmentService.createDepartment(departmentData);
      toast.success('Department created successfully!');
      setIsModalOpen(false);
      fetchDepartments();
    } catch (error) {
      toast.error(error.userMessage || 'Failed to create department');
      console.error('Error creating department:', error);
    }
  };

  const handleUpdateDepartment = async (departmentData) => {
    try {
      await departmentService.updateDepartment(editingDepartment.departmentId, departmentData);
      toast.success('Department updated successfully!');
      setIsModalOpen(false);
      setEditingDepartment(null);
      fetchDepartments();
    } catch (error) {
      toast.error(error.userMessage || 'Failed to update department');
      console.error('Error updating department:', error);
    }
  };

  const handleDeleteDepartment = async (departmentId) => {
    try {
      await departmentService.deleteDepartment(departmentId);
      toast.success('Department deleted successfully!');
      fetchDepartments();
    } catch (error) {
      toast.error(error.userMessage || 'Failed to delete department');
      console.error('Error deleting department:', error);
    }
  };

  const handleEdit = (department) => {
    setEditingDepartment(department);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingDepartment(null);
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading departments...</div>;
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Department Management</h1>
          <p className="text-gray-600">Manage organizational departments</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)}>
          Add New Department
        </Button>
      </div>

      <DepartmentTable
        departments={departments}
        onEdit={handleEdit}
        onDelete={handleDeleteDepartment}
      />

      <DepartmentModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        department={editingDepartment}
        onSubmit={editingDepartment ? handleUpdateDepartment : handleCreateDepartment}
        isEditing={!!editingDepartment}
      />
    </div>
  );
};

export default Departments;
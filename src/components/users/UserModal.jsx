// src/components/users/UserModal.jsx
import React, { useState, useEffect } from 'react';
import Button from '../ui/Button';
import { departmentService } from '../../services/departmentService';
import { toast } from 'react-toastify';

const UserModal = ({ 
  isOpen, 
  onClose, 
  user, 
  onSubmit, 
  departments: propDepartments, 
  roles, 
  isEditing 
}) => {
  const [formData, setFormData] = useState({
    username: '',
    fullName: '',
    email: '',
    phoneNumber: '',
    roleId: '',
    departmentId: ''
  });
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [departmentsLoading, setDepartmentsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFormData({
        username: user?.username || '',
        fullName: user?.fullName || '',
        email: user?.email || '',
        phoneNumber: user?.phoneNumber || '',
        roleId: user?.roleId?.toString() || '',
        departmentId: user?.departmentId?.toString() || ''
      });

      if (!propDepartments || propDepartments.length === 0) {
        fetchDepartments();
      } else {
        setDepartments(propDepartments);
      }
    }
  }, [isOpen, user, propDepartments]);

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

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.username || !formData.fullName || !formData.email || !formData.roleId) {
      toast.error('Please fill in all required fields');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      toast.error('Please enter a valid email address');
      return;
    }

    const departmentHeadRole = roles.find(r => r.roleName === 'DepartmentHead');
    if (departmentHeadRole && formData.roleId === departmentHeadRole.roleId.toString() && !formData.departmentId) {
      toast.error('Department is required for Department Head role');
      return;
    }

    setLoading(true);
    try {
      const submitData = {
        ...formData,
        roleId: parseInt(formData.roleId),
        departmentId: formData.departmentId ? parseInt(formData.departmentId) : null
      };
      
      await onSubmit(submitData);
      onClose();
    } catch (error) {
      // Error handling is done in the parent component
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-lg w-96 max-h-90vh overflow-y-auto shadow-2xl border border-gray-200">
        <h2 className="text-xl font-bold mb-4">
          {isEditing ? 'Edit User' : 'Create New User'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              Username <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="username"
              value={formData.username}
              onChange={handleInputChange}
              className="w-full p-2 border rounded"
              required
              disabled={isEditing}
              placeholder="Enter username"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleInputChange}
              className="w-full p-2 border rounded"
              required
              placeholder="Enter full name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Email <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              className="w-full p-2 border rounded"
              required
              placeholder="Enter email address"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Phone Number
            </label>
            <input
              type="tel"
              name="phoneNumber"
              value={formData.phoneNumber}
              onChange={handleInputChange}
              className="w-full p-2 border rounded"
              placeholder="Enter phone number"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Role <span className="text-red-500">*</span>
            </label>
            <select
              name="roleId"
              value={formData.roleId}
              onChange={handleInputChange}
              className="w-full p-2 border rounded"
              required
            >
              <option value="">Select Role</option>
              {roles.map(role => (
                <option key={role.roleId} value={role.roleId}>
                  {role.roleName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Department
              {formData.roleId && roles.find(r => r.roleId.toString() === formData.roleId)?.roleName === 'DepartmentHead' && (
                <span className="text-red-500"> *</span>
              )}
            </label>
            {departmentsLoading ? (
              <div className="w-full p-2 border rounded bg-gray-100">
                Loading departments...
              </div>
            ) : (
              <select
                name="departmentId"
                value={formData.departmentId}
                onChange={handleInputChange}
                className="w-full p-2 border rounded"
                required={formData.roleId && roles.find(r => r.roleId.toString() === formData.roleId)?.roleName === 'DepartmentHead'}
              >
                <option value="">Select Department</option>
                {departments.map(dept => (
                  <option key={dept.departmentId} value={dept.departmentId}>
                    {dept.name || dept.departmentName}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
            >
              {loading ? 'Saving...' : (isEditing ? 'Update User' : 'Create User')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UserModal;
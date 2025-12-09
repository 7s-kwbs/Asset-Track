// src/components/sidebars/Sidebar.jsx
import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import AdminSidebar from './AdminSidebar';
import DepartmentHeadSidebar from './DepartmentHeadSidebar';
import StaffSidebar from './StaffSidebar';

const Sidebar = () => {
  const { user } = useAuth();

  if (!user) {
    return <div className="bg-gray-800 w-20 md:w-64">Loading...</div>;
  }

  console.log('Sidebar user:', user); // Debug

  // Use roleName from API response or role from JWT
  const userRole = (user.roleName || user.role)?.toLowerCase();

  console.log('Detected role:', userRole);

  switch (userRole) {
    case 'admin':
      return <AdminSidebar />;
    case 'departmenthead':
      return <DepartmentHeadSidebar />;
    case 'staff':
      return <StaffSidebar />;
    default:
      console.warn('Unknown role:', userRole, 'Defaulting to Staff sidebar');
      return <StaffSidebar />;
  }
};

export default Sidebar;
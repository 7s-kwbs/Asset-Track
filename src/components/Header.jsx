// components/Header.jsx
import React from 'react';
import { useAuth } from "../hooks/useAuth";
import NotificationBell from './ui/NotificationBell'; // Correct import path

const Header = () => {
  const { user, logout } = useAuth();

  const getRoleDisplayName = (role) => {
    switch (role?.toLowerCase()) {
      case 'admin': return 'Admin';
      case 'departmenthead': return 'Department Head';
      case 'staff': return 'Staff';
      default: return role;
    }
  };

  return (
    <header className="bg-white shadow-sm border-b px-6 py-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">
          {getRoleDisplayName(user?.role)} Dashboard
        </h1>
        
        <div className="flex items-center space-x-4">
          {/* Add Notification Bell here */}
          <NotificationBell />
          
          <span className="text-gray-600">
            Welcome, {user?.username}
          </span>
          <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
            {getRoleDisplayName(user?.role)}
          </span>
          <button
            onClick={logout}
            className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
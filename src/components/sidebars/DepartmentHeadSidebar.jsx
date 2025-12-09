// src/components/sidebars/DeptHeadSidebar.jsx
import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';

const DeptHeadSidebar = () => {
  const location = useLocation();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isAssetsOpen, setIsAssetsOpen] = useState(false);

  // Asset Management submenu items
  const assetMenuItems = [
    { path: '/department/all-assets', label: 'All Assets', icon: '📋' },
    { path: '/department/department-assets', label: 'Department Assets', icon: '💼'},
    { path: '/department/asset-registration', label: 'Asset Registration', icon: '➕' },
    { path: '/department/asset-assignment', label: 'Asset Assignment', icon: '👥' },
    { path: '/department/asset-transfer', label: 'Asset Transfer', icon: '🔄' },
    { path: '/department/maintenance', label: 'Maintenance', icon: '🔧' },
    { path: '/department/asset-disposal', label: 'Asset Disposal', icon: '🗑️' },
    { path: '/department/depreciation', label: 'Depreciation', icon: '📉' },
  ];

  // Check if current path is an assets page
  const isAssetsPage = assetMenuItems.some(item => location.pathname === item.path);

  // Auto-open/close dropdowns when navigating
  useEffect(() => {
    setIsAssetsOpen(assetMenuItems.some(item => location.pathname === item.path));
  }, [location.pathname]);

  // Department Head menu items
  const deptMenuItems = [
    { path: '/department', label: 'Dashboard', icon: '📊', exact: true },
    { path: '/department/vendors', label: 'Vendor Management', icon: '🏢' },
    { path: '/department/reports', label: 'Reports', icon: '📈' },
    { path: '/department/profile', label: 'My Profile', icon: '👤' },
  ];

  return (
    <div className={`bg-gray-800 text-white min-h-screen transition-all duration-300 flex flex-col ${
      isSidebarCollapsed ? 'w-20' : 'w-64'
    }`}>
      {/* Sidebar Header - Updated with new branding */}
      <div className="p-4 border-b border-gray-700 flex-shrink-0">
        <div className="flex items-center justify-between">
          {!isSidebarCollapsed && (
            <div className="flex items-center space-x-3">
              {/* Logo Placeholder */}
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                <span className="text-white font-bold text-lg">AT</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">AssetTrack</h1>
                <p className="text-xs text-gray-400 mt-1">Tangible Fixed Asset Tracking System</p>
              </div>
            </div>
          )}
          {isSidebarCollapsed && (
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center mx-auto">
              <span className="text-white font-bold text-sm">AT</span>
            </div>
          )}
          <button
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="p-2 rounded-lg hover:bg-gray-700 transition-colors ml-2"
            title={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isSidebarCollapsed ? '→' : '←'}
          </button>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden py-4">
        <nav className="px-4">
          <ul className="space-y-2">
            {/* Main menu items */}
            {deptMenuItems.map((item) => (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) => 
                    `flex items-center p-3 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-300 hover:bg-gray-700'
                    }`
                  }
                  end={item.exact}
                  title={isSidebarCollapsed ? item.label : ''}
                >
                  <span className={`${isSidebarCollapsed ? 'text-xl' : 'mr-3 text-lg'}`}>
                    {item.icon}
                  </span>
                  {!isSidebarCollapsed && (
                    <span className="text-sm">{item.label}</span>
                  )}
                </NavLink>
              </li>
            ))}
            
            {/* Asset Management Dropdown - Consistent with Admin */}
            <li className="relative">
              <button
                onClick={() => setIsAssetsOpen(!isAssetsOpen)}
                className={`flex items-center justify-between w-full p-3 rounded-lg transition-colors ${
                  isAssetsOpen || isAssetsPage
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-300 hover:bg-gray-700'
                }`}
                title={isSidebarCollapsed ? 'Asset Management' : ''}
              >
                <div className="flex items-center">
                  <span className={`${isSidebarCollapsed ? 'text-xl' : 'mr-3 text-lg'}`}>
                    💻
                  </span>
                  {!isSidebarCollapsed && <span className="text-sm">Asset Management</span>}
                </div>
                {!isSidebarCollapsed && (
                  <span className={`transform transition-transform ${isAssetsOpen ? 'rotate-180' : ''}`}>
                    ▼
                  </span>
                )}
              </button>
              
              {/* Asset Submenu - Consistent with Admin */}
              {isAssetsOpen && !isSidebarCollapsed && (
                <ul className="ml-6 mt-2 space-y-2">
                  {assetMenuItems.map((item) => (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        className={({ isActive }) => 
                          `flex items-center p-3 rounded-lg transition-colors ${
                            isActive
                              ? 'bg-blue-500 text-white'
                              : 'text-gray-300 hover:bg-gray-600'
                          }`
                        }
                      >
                        <span className="mr-3 text-lg">{item.icon}</span>
                        <span className="text-sm">{item.label}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          </ul>
        </nav>
      </div>
    </div>
  );
};

export default DeptHeadSidebar;
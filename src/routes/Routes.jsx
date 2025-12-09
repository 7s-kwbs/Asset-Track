// routes/Routes.jsx
import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./Layout";
import ProtectedRoute from "./ProtectedRoute";
import Unauthorized from "../pages/auth/Unauthorized";
import { useAuth } from "../hooks/useAuth";
import Profile from "../pages/Profile";

// Admin Pages
import AdminDashboard from "../pages/admin/AdminDashboard";
import User_Management from "../pages/admin/User_Management";
import Vendor_Management from "../pages/admin/Vendor_Management";
import Report from "../pages/admin/Report";
import Institution from '../pages/admin/Institution';
import Departments from '../pages/admin/Departments';
import Categories from '../pages/admin/Categories';
import Locations from '../pages/admin/Locations';
import ActionLog from "../pages/admin/ActionLog";

// Import the asset components
import Assets from "../pages/admin/Assets";
import AssetRegistration from "../pages/admin/AssetRegistration";
import AssetAssignment from "../pages/admin/AssetAssignment";
import AssetTransfer from "../pages/admin/AssetTransfer";
import AssetMaintenance from "../pages/admin/AssetMaintenance";
import AssetDisposal from "../pages/admin/AssetDisposal";
import AssetDepreciation from "../pages/admin/AssetDepreciation";

// Department Head
import DeptDashboard from "../pages/departmentHead/DeptDashboard";
import DeptAsset_Management from "../pages/departmentHead/DeptAsset_Management";
import DeptMaintenance from "../pages/departmentHead/DeptMaintenance";
import DeptReport from "../pages/departmentHead/DeptReport";
import DeptAllAssets from "../pages/departmentHead/DeptAllAssets";
import DepartmentAssets from "../pages/departmentHead/DepartmentAssets";
import DeptAssetDepreciation from "../pages/departmentHead/DeptAssetDepreciation";
import DeptAssetDisposal from "../pages/departmentHead/DeptAssetDisposal";
import DeptAssetRegistration from "../pages/departmentHead/DeptAssetRegistration";
import DeptAssetTransfer from "../pages/departmentHead/DeptAssetTransfer";
import DeptAssetAssignment from "../pages/departmentHead/DeptAssetAssignment";
import DeptVendor_Management from "../pages/departmentHead/DeptVendor_Management";

// Staff
import StaffDashboard from "../pages/staff/StaffDashboard";
import StaffAsset_Management from "../pages/staff/StaffAsset_Management";
import StaffAssetRequest from "../pages/staff/StaffAssetRequest";
import StaffAllAsset from "../pages/staff/StaffAllAsset";
import StaffMyAssets from "../pages/staff/StaffMyAssets";
import StaffAssetDepreciation from "../pages/staff/StaffAssetDepreciation";
import StaffAssetDisposal from "../pages/staff/StaffAssetDisposal";
import StaffAssetMaintenance from "../pages/staff/StaffAssetMaintenance";
import StaffAssetTransfer from "../pages/staff/StaffAssetTransfer";
import StaffAssetRegistration from "../pages/staff/StaffAssetRegistration";
import StaffVendor_Management from "../pages/staff/StaffVendor_Management";
import StaffReport from "../pages/staff/StaffReport"; 

// Auth
import Login from "../pages/auth/Login";

const NavigateToDashboard = () => {
  const { user } = useAuth();

  if (user) {
    switch (user.role?.toLowerCase()) {
      case "admin":
        return <Navigate to="/admin" replace />;
      case "departmenthead":
        return <Navigate to="/department" replace />;
      case "staff":
        return <Navigate to="/staff" replace />;
      default:
        return <Navigate to="/login" replace />;
    }
  }

  return <Navigate to="/login" replace />;
};

const PageRoutes = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/unauthorized" element={<Unauthorized />} />

      {/* Admin Layout Route */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={["Admin"]}>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="assets" element={<Assets />} />
        <Route path="users" element={<User_Management />} />
        <Route path="vendors" element={<Vendor_Management />} />
        <Route path="reports" element={<Report />} />
        <Route path="action-log" element={<ActionLog />} />
        <Route path="institution" element={<Institution />} />
        <Route path="departments" element={<Departments />} />
        <Route path="categories" element={<Categories />} />
        <Route path="locations" element={<Locations />} />
        
        {/* Other Asset Management Routes */}
        <Route path="assets/register" element={<AssetRegistration />} />
        <Route path="assets/assignment" element={<AssetAssignment />} />
        <Route path="assets/transfer" element={<AssetTransfer />} />
        <Route path="assets/maintenance" element={<AssetMaintenance />} />
        <Route path="assets/disposal" element={<AssetDisposal />} />
        <Route path="assets/depreciation" element={<AssetDepreciation />} />
        
        <Route path="profile" element={<Profile />} />
      </Route>

      {/* Department Head Layout Route */}
      <Route
        path="/department"
        element={
          <ProtectedRoute allowedRoles={["DepartmentHead"]}>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DeptDashboard />} />
        <Route path="dashboard" element={<DeptDashboard />} />
        {/* Asset Management Routes - Department Head can only see their department data */}
        <Route path="all-assets" element={<DeptAllAssets />} />
        <Route path="department-assets" element={<DepartmentAssets />} />
        <Route path="asset-registration" element={<DeptAssetRegistration />} />
        <Route path="asset-assignment" element={<DeptAssetAssignment />} />
        <Route path="asset-transfer" element={<DeptAssetTransfer />} />
        <Route path="maintenance" element={<DeptMaintenance />} />
        <Route path="asset-disposal" element={<DeptAssetDisposal />} />
        <Route path="depreciation" element={<DeptAssetDepreciation />} />
        <Route path="vendors" element={<DeptVendor_Management />} />
        {/* Other Routes */}
        <Route path="reports" element={<DeptReport />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      {/* Staff Layout Route */}
      <Route
        path="/staff"
        element={
          <ProtectedRoute allowedRoles={["Staff"]}>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<StaffDashboard />} />
        <Route path="dashboard" element={<StaffDashboard />} />
        <Route path="assets" element={<StaffAsset_Management />} />
        <Route path="requests" element={<StaffAssetRequest />} />
        <Route path="reports" element={<StaffReport />} /> {/* Added Reports route */}
        <Route path="profile" element={<Profile />} />
        <Route path="allAssets" element={<StaffAllAsset />} />
        <Route path="staffAsset" element={<StaffMyAssets />} />
        <Route path="AssetDepreciation" element={<StaffAssetDepreciation />} />
        <Route path="AssetDisposal" element={<StaffAssetDisposal />} />
        <Route path="AssetMaintenance" element={<StaffAssetMaintenance />} />
        <Route path="AssetTransfer" element={<StaffAssetTransfer />} />
        <Route path="AssetRegistration" element={<StaffAssetRegistration />} />
        <Route path="vendors" element={<StaffVendor_Management />} />
      </Route>

      {/* Redirects */}
      <Route path="/" element={<NavigateToDashboard />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
};

export default PageRoutes;
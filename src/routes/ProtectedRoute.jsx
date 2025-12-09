// routes/ProtectedRoute.jsx
import React, { useState, useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from "../hooks/useAuth";
import ForcePasswordChange from '../components/ForcePasswordChange';

const ProtectedRoute = ({ allowedRoles, children }) => {
  const { user, loading, requiresPasswordChange } = useAuth();
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!loading && user && requiresPasswordChange) {
      // Only show password change after everything is loaded
      setShowPasswordChange(true);
    }
    setInitialized(true);
  }, [user, loading, requiresPasswordChange]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Show password change modal if required (only after initialization)
  if (initialized && showPasswordChange) {
    return (
      <>
        <ForcePasswordChange onPasswordChanged={() => setShowPasswordChange(false)} />
        <div className="blur-sm">
          {children ? children : <Outlet />}
        </div>
      </>
    );
  }

  const userRole = user.role?.trim()?.toLowerCase();
  const allowedRolesNormalized = allowedRoles.map(r => r.trim().toLowerCase());

  if (!userRole || !allowedRolesNormalized.includes(userRole)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children ? children : <Outlet />;
};

export default ProtectedRoute;
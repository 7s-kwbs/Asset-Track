// src/context/AuthContext.jsx
import React, { createContext, useEffect, useState, useCallback } from "react";
import { jwtDecode } from "jwt-decode";
import { useNavigate } from "react-router-dom";
import { authApi } from "../services/api";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [requiresPasswordChange, setRequiresPasswordChange] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const initializeAuth = () => {
      const token = localStorage.getItem("token");
      const storedUserData = localStorage.getItem("userData");
      
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const decoded = jwtDecode(token);

        // Validate token structure
        if (!decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role']) {
          throw new Error("Invalid token structure - missing role claim");
        }

        // Check token expiration
        if (decoded.exp && Date.now() >= decoded.exp * 1000) {
          throw new Error("Token expired");
        }

        const isSuperAdmin = decoded.IsSuperAdmin === 'True' || decoded['IsSuperAdmin'] === 'True';
        const isTempPassword = decoded.IsTempPassword === 'True' || decoded['IsTempPassword'] === 'True';
        
        // Extract department information
        const departmentId = decoded.DepartmentId || 
                            decoded['DepartmentId'] || 
                            decoded.departmentId ||
                            decoded['departmentId'] ||
                            decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/departmentid'] ||
                            null;
        
        const departmentName = decoded.DepartmentName || 
                              decoded['DepartmentName'] || 
                              decoded.departmentName ||
                              decoded['departmentName'] ||
                              decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/departmentname'] ||
                              null;

        // Convert departmentId to number if it's a string
        const parsedDepartmentId = departmentId ? 
          (typeof departmentId === 'string' ? parseInt(departmentId, 10) : departmentId) : 
          null;

        // Only require password change for non-superadmin users with temp passwords
        const shouldRequirePasswordChange = !isSuperAdmin && isTempPassword;
        setRequiresPasswordChange(shouldRequirePasswordChange);

        const storedUserData = localStorage.getItem("userData");
        const userData = storedUserData ? JSON.parse(storedUserData) : {};

        const userObject = {
          token,
          userId: decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ||
                  decoded.sub ||
                  decoded.nameid,
          username: decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ||
                    decoded.unique_name ||
                    decoded.preferred_username ||
                    decoded.username,
          role: decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'],
          isSuperAdmin,
          isTempPassword,
          departmentId: parsedDepartmentId,
          departmentName,
          ...userData,
        };

        setUser(userObject);

      } catch (error) {
        console.error("Authentication initialization failed:", error);
        // Clear invalid data
        localStorage.removeItem("token");
        localStorage.removeItem("userData");
        setUser(null);
        
        // Redirect to login if token is invalid
        if (error.message.includes('expired') || error.message.includes('invalid')) {
          navigate('/login', { replace: true });
        }
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, [navigate]);

  const login = useCallback(async (username, password, requestedRole) => {
    try {
      setLoading(true);
      
      if (!username?.trim() || !password || !requestedRole) {
        throw new Error("All fields are required");
      }

      const response = await authApi.login({ 
        username: username.trim(), 
        password, 
        requestedRole 
      });

      if (!response?.data?.token) {
        throw new Error("Authentication failed - no token received");
      }

      const token = response.data.token;
      const decoded = jwtDecode(token);
      
      const userRole = decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];
      if (userRole !== requestedRole) {
        throw new Error(`Role authorization failed. Expected: ${requestedRole}, Got: ${userRole}`);
      }

      // Get IsSuperAdmin from the API response User object
      const userFromResponse = response.data.User;
      const isSuperAdmin = userFromResponse?.IsSuperAdmin || userFromResponse?.isSuperAdmin || false;
      
      const isTempPassword = decoded.IsTempPassword === 'True' || decoded['IsTempPassword'] === 'True';
      
      // Extract department information
      const departmentId = decoded.DepartmentId || 
                          decoded['DepartmentId'] || 
                          decoded.departmentId ||
                          decoded['departmentId'] ||
                          decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/departmentid'] ||
                          null;
      
      const departmentName = decoded.DepartmentName || 
                            decoded['DepartmentName'] || 
                            decoded.departmentName ||
                            decoded['departmentName'] ||
                            decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/departmentname'] ||
                            null;

      // Convert departmentId to number if it's a string
      const parsedDepartmentId = departmentId ? 
        (typeof departmentId === 'string' ? parseInt(departmentId, 10) : departmentId) : 
        null;

      // Only require password change for non-superadmin users with temp passwords
      const shouldRequirePasswordChange = !isSuperAdmin && isTempPassword;
      setRequiresPasswordChange(shouldRequirePasswordChange);

      localStorage.setItem("token", token);
      
      const userData = {
        token,
        userId: userFromResponse?.UserId || 
                decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ||
                decoded.sub,
        username: userFromResponse?.Username || 
                  decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ||
                  decoded.unique_name,
        role: userRole,
        isSuperAdmin: isSuperAdmin,
        isTempPassword,
        departmentId: parsedDepartmentId,
        departmentName,
        ...userFromResponse,
      };

      setUser(userData);
      localStorage.setItem("userData", JSON.stringify(userData));

      return true;
    } catch (error) {
      console.error("Login error:", error);
      
      let errorMessage = "Login failed. Please try again.";
      
      if (error.response) {
        const status = error.response.status;
        const data = error.response.data;
        
        if (status === 400) {
          errorMessage = data.message || "Invalid username or password";
        } else if (status === 401) {
          errorMessage = "Unauthorized access. Please check your credentials.";
        } else if (status === 403) {
          errorMessage = "Access denied. You don't have permission to access this role.";
        } else {
          errorMessage = data.message || `Login failed (Error ${status})`;
        }
      } else if (error.request) {
        errorMessage = "Network error. Please check your connection.";
      } else {
        errorMessage = error.message || "Login failed. Please try again.";
      }
      
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    try {
      const response = await authApi.changePassword({ currentPassword, newPassword });
      
      // Extract data from response
      const { User, RequiresPasswordChange } = response.data;
      
      // Update the user state with the new data
      setUser(prev => ({ 
        ...prev, 
        ...User,
        isTempPassword: false 
      }));
      
      // Update requiresPasswordChange state
      setRequiresPasswordChange(RequiresPasswordChange || false);
      
      // Update localStorage with new user data
      const storedUserData = JSON.parse(localStorage.getItem("userData") || "{}");
      const updatedUserData = {
        ...storedUserData,
        ...User,
        isTempPassword: false
      };
      
      localStorage.setItem("userData", JSON.stringify(updatedUserData));
      
      return true;
    } catch (error) {
      console.error("Password change error:", error);
      throw new Error(error.userMessage || "Password change failed");
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("userData");
    setUser(null);
    setRequiresPasswordChange(false);
    navigate("/login", { replace: true });
  }, [navigate]);

  const updateUser = useCallback((updatedUserData) => {
    setUser(prevUser => {
      const newUser = {
        ...prevUser,
        ...updatedUserData
      };
      
      if (updatedUserData) {
        const currentUserData = JSON.parse(localStorage.getItem("userData") || "{}");
        const mergedUserData = {
          ...currentUserData,
          ...updatedUserData
        };
        localStorage.setItem("userData", JSON.stringify(mergedUserData));
      }
      
      return newUser;
    });
  }, []);

  const hasDepartmentData = useCallback(() => {
    return !!(user?.departmentId && user?.departmentName);
  }, [user]);

  const getDepartmentInfo = useCallback(() => {
    return {
      departmentId: user?.departmentId,
      departmentName: user?.departmentName,
      hasDepartment: !!(user?.departmentId && user?.departmentName)
    };
  }, [user]);

  const contextValue = React.useMemo(() => ({
    user,
    login,
    logout,
    updateUser,
    changePassword,
    loading,
    requiresPasswordChange,
    isAuthenticated: !!user,
    role: user?.role,
    roleName: user?.roleName,
    username: user?.username,
    departmentName: user?.departmentName,
    departmentId: user?.departmentId,
    isSuperAdmin: user?.isSuperAdmin || false,
    hasDepartmentData: hasDepartmentData(),
    getDepartmentInfo,
    isDepartmentHead: user?.role === 'DepartmentHead',
    isAdmin: user?.role === 'Admin',
    isStaff: user?.role === 'Staff',
  }), [
    user, 
    loading, 
    login, 
    logout, 
    updateUser, 
    changePassword, 
    requiresPasswordChange,
    hasDepartmentData,
    getDepartmentInfo
  ]);

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};
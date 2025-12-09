// src/hooks/useDepartment.js
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

export const useDepartment = () => {
  const { user } = useContext(AuthContext);
  
  const isDepartmentHead = user?.role === 'DepartmentHead';
  const departmentId = user?.departmentId;
  const departmentName = user?.departmentName;
  
  const canAccessDepartmentData = (targetDepartmentId) => {
    if (user?.role === 'Admin') return true;
    if (user?.role === 'DepartmentHead') {
      return user.departmentId == targetDepartmentId;
    }
    return false;
  };
  
  return {
    isDepartmentHead,
    departmentId,
    departmentName,
    canAccessDepartmentData
  };
};
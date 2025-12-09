import React from 'react';
import { useLocation, Link } from 'react-router-dom';

const Unauthorized = () => {
  const location = useLocation();
  const state = location.state || {};

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full">
        <h1 className="text-2xl font-bold text-red-600 mb-4">403 - Access Denied</h1>
        
        {state.attemptedRole && (
          <p className="mb-2">
            Your role: <span className="font-semibold">{state.attemptedRole}</span>
          </p>
        )}
        
        {state.requiredRoles && (
          <p className="mb-4">
            Required roles: <span className="font-semibold">
              {state.requiredRoles.join(', ')}
            </span>
          </p>
        )}

        <p className="mb-6 text-gray-700">
          You don't have permission to access this page.
        </p>

        <Link 
          to="/login" 
          className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded text-center block transition-colors"
        >
          Return to Login
        </Link>
      </div>
    </div>
  );
};

export default Unauthorized;
// src/routes/Layout.jsx - This should be correct
import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from '../components/Header';
import Sidebar from '../components/sidebars/Sidebar'; // Make sure this path is correct

const Layout = () => {
  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar /> {/* This should show the correct sidebar based on user role */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-x-hidden overflow-y-auto">
          <div className="container mx-auto px-6 py-0">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
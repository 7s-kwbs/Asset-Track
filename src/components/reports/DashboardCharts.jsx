// src/components/reports/DashboardCharts.jsx
import React from 'react';

const DashboardCharts = ({ data }) => {
  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(value);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
      {/* Department Distribution */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h3 className="text-lg font-semibold mb-4">Department Distribution</h3>
        <div className="space-y-2">
          {data.departmentDistribution?.map((item, index) => (
            <div key={index} className="flex justify-between items-center">
              <span className="text-sm text-gray-600">{item.name}</span>
              <span className="text-sm font-semibold">{formatCurrency(item.value)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Status Distribution */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h3 className="text-lg font-semibold mb-4">Status Distribution</h3>
        <div className="space-y-2">
          {data.statusDistribution?.map((item, index) => (
            <div key={index} className="flex justify-between items-center">
              <span className="text-sm text-gray-600">{item.name}</span>
              <span className="text-sm font-semibold">{item.value} assets</span>
            </div>
          ))}
        </div>
      </div>

      {/* Lifecycle Distribution */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h3 className="text-lg font-semibold mb-4">Asset Lifecycle</h3>
        <div className="space-y-2">
          {data.lifecycleDistribution?.map((item, index) => (
            <div key={index} className="flex justify-between items-center">
              <span className="text-sm text-gray-600">{item.name}</span>
              <span className="text-sm font-semibold">{formatCurrency(item.value)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Value Trend */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h3 className="text-lg font-semibold mb-4">Value Trend (Last 6 Months)</h3>
        <div className="space-y-2">
          {data.valueTrend?.slice(-6).map((item, index) => (
            <div key={index} className="flex justify-between items-center">
              <span className="text-sm text-gray-600">
                {new Date(item.date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
              </span>
              <span className="text-sm font-semibold">{formatCurrency(item.totalValue)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DashboardCharts;
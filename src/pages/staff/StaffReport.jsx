// src/pages/staff/StaffReport.jsx
import React, { useState, useEffect } from 'react';
import ReportFilters from '../../components/reports/ReportFilters';
import ReportTable from '../../components/reports/ReportTable';
import DashboardCharts from '../../components/reports/DashboardCharts';
import Button from '../../components/ui/Button';
import reportService from '../../services/reportService';
import { departmentService } from '../../services/departmentService';
import { toast } from 'react-toastify';

const StaffReport = () => {
  const [activeTab, setActiveTab] = useState('inventory');
  const [departments, setDepartments] = useState([]);
  const [filters, setFilters] = useState({
    status: '',
    departmentId: '',
    fromDate: '',
    toDate: '',
    format: 'CSV'
  });
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState([]);
  const [graphicalData, setGraphicalData] = useState(null);

  useEffect(() => {
    fetchDepartments();
    fetchGraphicalSummary();
  }, []);

  const fetchDepartments = async () => {
    try {
      const response = await departmentService.getDepartments();
      setDepartments(response.data);
    } catch (error) {
      toast.error(error.userMessage || 'Failed to fetch departments');
    }
  };

  const fetchGraphicalSummary = async () => {
    try {
      const response = await reportService.getGraphicalSummary();
      setGraphicalData(response.data);
    } catch (error) {
      toast.error(error.userMessage || 'Failed to fetch dashboard data');
    }
  };

  const handleGenerateReport = async () => {
    setLoading(true);
    try {
      let response;
      switch (activeTab) {
        case 'inventory':
          response = await reportService.getInventoryReport(filters);
          break;
        case 'assignment':
          response = await reportService.getAssignmentReport(filters.departmentId);
          break;
        case 'disposal':
          response = await reportService.getDisposalReport(filters);
          break;
        default:
          return;
      }
      setReportData(response.data);
    } catch (error) {
      toast.error(error.userMessage || 'Failed to generate report');
      setReportData([]);
    } finally {
      setLoading(false);
    }
  };

  const handleExportReport = async () => {
    setLoading(true);
    try {
      let response;
      switch (activeTab) {
        case 'inventory':
          response = await reportService.exportInventoryReport(filters);
          break;
        case 'assignment':
          response = await reportService.exportAssignmentReport(filters);
          break;
        case 'disposal':
          response = await reportService.exportDisposalReport(filters);
          break;
        default:
          return;
      }

      // Handle file download
      const blob = new Blob([response.data], { type: response.headers['content-type'] });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      const contentDisposition = response.headers['content-disposition'];
      let fileName = `${activeTab}-report.${filters.format.toLowerCase()}`;
      if (contentDisposition) {
        const fileNameMatch = contentDisposition.match(/filename="?(.+)"?/);
        if (fileNameMatch && fileNameMatch[1]) {
          fileName = fileNameMatch[1];
        }
      }
      
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success('Report exported successfully!');
    } catch (error) {
      // Handle 400 errors with blob response
      if (error.response?.status === 400 && error.response.data instanceof Blob) {
        try {
          const errorText = await error.response.data.text();
          console.error('Backend validation error:', errorText);
          toast.error(`Export failed: ${errorText}`);
        } catch (blobError) {
          toast.error('Export failed: Invalid request parameters');
        }
      } else {
        toast.error(error.userMessage || 'Failed to export report');
      }
    } finally {
      setLoading(false);
    }
  };

  const getTableColumns = () => {
    switch (activeTab) {
      case 'inventory':
        return [
          { key: 'assetCode', title: 'Asset Code' },
          { key: 'assetName', title: 'Asset Name' },
          { key: 'department', title: 'Department' },
          { key: 'category', title: 'Category' },
          { key: 'vendor', title: 'Vendor' },
          { key: 'status', title: 'Status' },
          { key: 'purchaseDate', title: 'Purchase Date' },
          { key: 'purchaseCost', title: 'Purchase Cost' },
          { key: 'currentValue', title: 'Current Value' }
        ];
      case 'assignment':
        return [
          { key: 'assetName', title: 'Asset Name' },
          { key: 'assetCode', title: 'Asset Code' },
          { key: 'assignedTo', title: 'Assigned To' },
          { key: 'assignmentDate', title: 'Assignment Date' }
        ];
      case 'disposal':
        return [
          { key: 'assetName', title: 'Asset Name' },
          { key: 'assetCode', title: 'Asset Code' },
          { key: 'disposalDate', title: 'Disposal Date' },
          { key: 'disposalMethod', title: 'Disposal Method' },
          { key: 'disposalValue', title: 'Disposal Value' },
          { key: 'disposedBy', title: 'Disposed By' }
        ];
      default:
        return [];
    }
  };

  const getReportTitle = () => {
    switch (activeTab) {
      case 'inventory': return 'Inventory Report';
      case 'assignment': return 'Assignment Report';
      case 'disposal': return 'Disposal Report';
      default: return 'Report';
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
          <p className="text-gray-600">Generate and export asset reports</p>
        </div>
      </div>

      {/* Dashboard Charts */}
      {graphicalData && <DashboardCharts data={graphicalData} />}

      {/* Report Tabs */}
      <div className="mb-6">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {['inventory', 'assignment', 'disposal'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)} Reports
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Filters */}
      <ReportFilters
        filters={{ ...filters, departments }}
        onFilterChange={setFilters}
        onGenerate={handleGenerateReport}
        onExport={handleExportReport}
        loading={loading}
      />

      {/* Report Results */}
      {reportData.length > 0 && (
        <ReportTable
          data={reportData}
          columns={getTableColumns()}
          title={getReportTitle()}
        />
      )}
    </div>
  );
};

export default StaffReport;
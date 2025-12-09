// src/pages/admin/ActionLog.jsx
import React, { useState, useEffect } from 'react';
import { actionLogService } from '../../services/assetService';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';

const ActionLog = () => {
  const [logs, setLogs] = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  // Filter states
  const [filters, setFilters] = useState({
    fromDate: '',
    toDate: '',
    entityType: '',
    actionType: '',
    searchTerm: ''
  });

  // Available entity types and action types
  const entityTypes = [
    'All', 'Asset', 'User', 'Vendor', 'Department', 
    'Category', 'Location', 'Transfer', 'Disposal', 
    'Maintenance', 'Depreciation'
  ];

  const actionTypes = [
    'All', 'Create', 'Update', 'Delete', 'Approve', 
    'Reject', 'Transfer', 'Assign', 'Dispose', 'Maintain'
  ];

  useEffect(() => {
    fetchActionLogs();
  }, []);

  useEffect(() => {
    filterLogs();
  }, [logs, filters]);

  const fetchActionLogs = async () => {
    try {
      setLoading(true);
      setError('');

      // Prepare API filters
      const apiFilters = {};
      if (filters.fromDate) apiFilters.fromDate = filters.fromDate;
      if (filters.toDate) apiFilters.toDate = filters.toDate;
      if (filters.entityType && filters.entityType !== 'All') apiFilters.entityType = filters.entityType;
      if (filters.actionType && filters.actionType !== 'All') apiFilters.actionType = filters.actionType;

      const response = await actionLogService.getActionLogs(apiFilters);
      
      // Handle different response structures
      let logsData = [];
      if (Array.isArray(response.data)) {
        logsData = response.data;
      } else if (response.data && Array.isArray(response.data.logs)) {
        logsData = response.data.logs;
      } else if (response.data && Array.isArray(response.data.items)) {
        logsData = response.data.items;
      } else if (response.data && Array.isArray(response.data.data)) {
        logsData = response.data.data;
      }

      console.log('Action logs loaded:', logsData);
      setLogs(logsData);
    } catch (err) {
      setError('Failed to load action logs');
      console.error('Error fetching action logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const filterLogs = () => {
    let result = logs;

    // Search filter
    if (filters.searchTerm) {
      const term = filters.searchTerm.toLowerCase();
      result = result.filter(log => 
        (log.username && log.username.toLowerCase().includes(term)) ||
        (log.entityType && log.entityType.toLowerCase().includes(term)) ||
        (log.actionType && log.actionType.toLowerCase().includes(term)) ||
        (log.description && log.description.toLowerCase().includes(term)) ||
        (log.entityId && log.entityId.toLowerCase().includes(term))
      );
    }

    setFilteredLogs(result);
  };

  const handleFilterChange = (name, value) => {
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleViewDetails = (log) => {
    setSelectedLog(log);
    setShowDetailsModal(true);
  };

  const handleClearFilters = () => {
    setFilters({
      fromDate: '',
      toDate: '',
      entityType: '',
      actionType: '',
      searchTerm: ''
    });
  };

  const handleApplyFilters = () => {
    fetchActionLogs();
  };

  // Helper function to get action badge class
  const getActionBadgeClass = (actionType) => {
    switch (actionType?.toLowerCase()) {
      case 'create':
        return 'bg-green-100 text-green-800';
      case 'update':
        return 'bg-blue-100 text-blue-800';
      case 'delete':
        return 'bg-red-100 text-red-800';
      case 'approve':
        return 'bg-teal-100 text-teal-800';
      case 'reject':
        return 'bg-orange-100 text-orange-800';
      case 'transfer':
        return 'bg-purple-100 text-purple-800';
      case 'assign':
        return 'bg-indigo-100 text-indigo-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Helper function to get entity badge class
  const getEntityBadgeClass = (entityType) => {
    switch (entityType?.toLowerCase()) {
      case 'asset':
        return 'bg-blue-100 text-blue-800';
      case 'user':
        return 'bg-green-100 text-green-800';
      case 'vendor':
        return 'bg-purple-100 text-purple-800';
      case 'department':
        return 'bg-orange-100 text-orange-800';
      case 'category':
        return 'bg-teal-100 text-teal-800';
      case 'location':
        return 'bg-indigo-100 text-indigo-800';
      case 'transfer':
        return 'bg-pink-100 text-pink-800';
      case 'disposal':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Helper function to format date
  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return 'N/A';
    }
  };

  // Helper function to get action icon
  const getActionIcon = (actionType) => {
    switch (actionType?.toLowerCase()) {
      case 'create': return '➕';
      case 'update': return '✏️';
      case 'delete': return '🗑️';
      case 'approve': return '✅';
      case 'reject': return '❌';
      case 'transfer': return '🔄';
      case 'assign': return '👥';
      case 'dispose': return '♻️';
      case 'maintain': return '🔧';
      default: return '📝';
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="container mx-auto px-4 py-4">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Action Log</h1>
          <p className="text-gray-600">Track all system activities and user actions</p>
        </div>
        <Button onClick={fetchActionLogs} variant="outline">
          🔄 Refresh
        </Button>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {/* Filters Section */}
      <div className="bg-white shadow-md rounded p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Filters</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <Input
            label="From Date"
            type="date"
            value={filters.fromDate}
            onChange={(e) => handleFilterChange('fromDate', e.target.value)}
          />
          
          <Input
            label="To Date"
            type="date"
            value={filters.toDate}
            onChange={(e) => handleFilterChange('toDate', e.target.value)}
          />
          
          <Select
            label="Entity Type"
            value={filters.entityType}
            onChange={(e) => handleFilterChange('entityType', e.target.value)}
            options={entityTypes.map(type => ({ value: type, label: type }))}
          />
          
          <Select
            label="Action Type"
            value={filters.actionType}
            onChange={(e) => handleFilterChange('actionType', e.target.value)}
            options={actionTypes.map(type => ({ value: type, label: type }))}
          />
          
          <Input
            label="Search"
            placeholder="Search logs..."
            value={filters.searchTerm}
            onChange={(e) => handleFilterChange('searchTerm', e.target.value)}
          />
        </div>
        
        <div className="flex justify-end space-x-4 mt-4">
          <Button 
            variant="outline" 
            onClick={handleClearFilters}
          >
            Clear Filters
          </Button>
          <Button 
            onClick={handleApplyFilters}
          >
            Apply Filters
          </Button>
        </div>
      </div>

      {/* Results Count */}
      <div className="mb-4 flex justify-between items-center">
        <p className="text-gray-600">
          Showing {filteredLogs.length} of {logs.length} log entries
        </p>
        {filters.searchTerm && (
          <p className="text-sm text-gray-500">
            Filtered by: "{filters.searchTerm}"
          </p>
        )}
      </div>

      {/* Action Logs Table */}
      <div className="bg-white shadow-md rounded overflow-hidden">
        {filteredLogs.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-20">
                    Action
                  </th>
                  <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-32">
                    User
                  </th>
                  <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-28">
                    Entity
                  </th>
                  <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-40">
                    Description
                  </th>
                  <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-40">
                    Date & Time
                  </th>
                  <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-24">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredLogs.map((log) => (
                  <tr key={log.logId} className="hover:bg-gray-50">
                    <td className="px-2 py-2 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className="text-sm mr-1">{getActionIcon(log.actionType)}</span>
                        <span className={`px-1.5 py-0.5 text-xs rounded-full ${getActionBadgeClass(log.actionType)}`}>
                          {log.actionType}
                        </span>
                      </div>
                    </td>
                    <td className="px-2 py-2 whitespace-nowrap">
                      <div className="text-xs font-medium text-gray-900 truncate">
                        {log.username || 'Unknown User'}
                      </div>
                      <div className="text-xs text-gray-500 truncate">
                        ID: {log.userId ? log.userId.substring(0, 6) + '...' : 'N/A'}
                      </div>
                    </td>
                    <td className="px-2 py-2 whitespace-nowrap">
                      <div className="flex flex-col space-y-1">
                        <span className={`px-1.5 py-0.5 text-xs rounded-full ${getEntityBadgeClass(log.entityType)} text-center`}>
                          {log.entityType}
                        </span>
                        {log.entityId && log.entityId !== 'N/A' && (
                          <span className="text-xs text-gray-500 text-center truncate">
                            {log.entityId.length > 8 ? log.entityId.substring(0, 6) + '...' : log.entityId}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-2">
                      <div className="text-xs text-gray-900 line-clamp-2 max-w-xs">
                        {log.description || 'No description'}
                      </div>
                    </td>
                    <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-500">
                      {formatDateTime(log.actionDate)}
                    </td>
                    <td className="px-2 py-2 whitespace-nowrap">
                      <button
                        onClick={() => handleViewDetails(log)}
                        className="text-indigo-600 hover:text-indigo-900 text-xs bg-indigo-50 hover:bg-indigo-100 px-2 py-1 rounded transition-colors"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="text-gray-400 text-6xl mb-4">📋</div>
            <p className="text-gray-500 text-lg">No action logs found</p>
            <p className="text-gray-400 mt-2">
              {logs.length === 0 ? 'No actions have been logged yet' : 'No logs match your search criteria'}
            </p>
          </div>
        )}
      </div>

      {/* Log Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title="Action Log Details"
        size="lg"
      >
        {selectedLog && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <h4 className="font-semibold text-gray-700 text-sm">Action Type:</h4>
                <div className="flex items-center mt-1">
                  <span className="text-sm mr-1">{getActionIcon(selectedLog.actionType)}</span>
                  <span className={`px-1.5 py-0.5 text-xs rounded-full ${getActionBadgeClass(selectedLog.actionType)}`}>
                    {selectedLog.actionType}
                  </span>
                </div>
              </div>
              
              <div>
                <h4 className="font-semibold text-gray-700 text-sm">Entity Type:</h4>
                <div className="mt-1">
                  <span className={`px-1.5 py-0.5 text-xs rounded-full ${getEntityBadgeClass(selectedLog.entityType)}`}>
                    {selectedLog.entityType}
                  </span>
                </div>
              </div>
              
              <div>
                <h4 className="font-semibold text-gray-700 text-sm">User:</h4>
                <p className="mt-1 text-xs">{selectedLog.username || 'Unknown User'}</p>
                <p className="text-xs text-gray-500">ID: {selectedLog.userId}</p>
              </div>
              
              <div>
                <h4 className="font-semibold text-gray-700 text-sm">Entity ID:</h4>
                <p className="mt-1 text-xs font-mono">{selectedLog.entityId || 'N/A'}</p>
              </div>
              
              <div>
                <h4 className="font-semibold text-gray-700 text-sm">Date & Time:</h4>
                <p className="mt-1 text-xs">{formatDateTime(selectedLog.actionDate)}</p>
              </div>
              
              <div>
                <h4 className="font-semibold text-gray-700 text-sm">Log ID:</h4>
                <p className="mt-1 text-xs font-mono">{selectedLog.logId}</p>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold text-gray-700 text-sm">Description:</h4>
              <div className="mt-1 p-2 bg-gray-50 rounded-md">
                <p className="text-xs text-gray-700 whitespace-pre-wrap">
                  {selectedLog.description || 'No description provided'}
                </p>
              </div>
            </div>
            
            <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
              <div className="flex items-start">
                <span className="text-blue-500 mr-2 text-sm">ℹ️</span>
                <div>
                  <p className="text-xs text-blue-800 font-medium">System Activity Record</p>
                  <p className="text-xs text-blue-600 mt-1">
                    This log entry was automatically created by the system to track user activities and maintain audit trails.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ActionLog;
// src/pages/admin/AssetMaintenance.jsx
import { useState, useEffect, useContext, useRef } from 'react';
import { AuthContext } from '../../context/AuthContext';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { assetService } from '../../services/assetService';
import { 
  maintenanceService, 
  MAINTENANCE_CONSTANTS,
  MAINTENANCE_OPTIONS,
  maintenanceHelpers,
  maintenanceFormHelpers,
  MAINTENANCE_FORM_TEMPLATES
} from '../../services/maintenanceService';

const AssetMaintenance = () => {
  const { user } = useContext(AuthContext);
  const [maintenances, setMaintenances] = useState([]);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Modal states
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [showReviseModal, setShowReviseModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  
  const [selectedMaintenance, setSelectedMaintenance] = useState(null);
  const [showActionsDropdown, setShowActionsDropdown] = useState(null);
  
  // Stats state
  const [stats, setStats] = useState(null);
  const [showStats, setShowStats] = useState(false);i

  // Form states
  const [maintenanceForm, setMaintenanceForm] = useState(MAINTENANCE_FORM_TEMPLATES.CREATE);
  const [completionForm, setCompletionForm] = useState(MAINTENANCE_FORM_TEMPLATES.COMPLETE);
  const [closureForm, setClosureForm] = useState(MAINTENANCE_FORM_TEMPLATES.CLOSE);
  const [revisionForm, setRevisionForm] = useState(MAINTENANCE_FORM_TEMPLATES.REVISE);
  const [deleteReason, setDeleteReason] = useState('');

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');

  // Refs for dropdown positioning
  const actionButtonRefs = useRef({});
  const dropdownRefs = useRef({});

  useEffect(() => {
    fetchData();
    fetchStats();
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      Object.values(dropdownRefs.current).forEach((ref) => {
        if (ref && !ref.contains(event.target)) {
          const scheduleId = Object.keys(dropdownRefs.current).find(
            key => dropdownRefs.current[key] === ref
          );
          if (scheduleId && showActionsDropdown === scheduleId) {
            setShowActionsDropdown(null);
          }
        }
      });
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showActionsDropdown]);

  // Helper to check if dropdown should open upwards
  const shouldOpenUpwards = (scheduleId) => {
    const button = actionButtonRefs.current[scheduleId];
    if (!button) return false;
    
    const rect = button.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const dropdownHeight = 200; // Reduced height for better visibility
    
    return spaceBelow < dropdownHeight;
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch assets
      const assetsResponse = await assetService.getAssets();
      let assetsData = [];
      
      if (Array.isArray(assetsResponse.data)) {
        assetsData = assetsResponse.data;
      } else if (assetsResponse.data && Array.isArray(assetsResponse.data.assets)) {
        assetsData = assetsResponse.data.assets;
      } else if (assetsResponse.data && Array.isArray(assetsResponse.data.items)) {
        assetsData = assetsResponse.data.items;
      } else if (assetsResponse.data && Array.isArray(assetsResponse.data.data)) {
        assetsData = assetsResponse.data.data;
      }
      setAssets(assetsData);

      // Fetch all maintenance schedules (Admin only)
      const maintenanceResponse = await maintenanceService.getAllMaintenanceSchedules();
      
      // Format maintenance data for display
      const formattedMaintenances = (maintenanceResponse.data || []).map(maintenance => 
        maintenanceFormHelpers.formatMaintenanceData(maintenance)
      );
      
      setMaintenances(formattedMaintenances);

    } catch (err) {
      setError('Failed to load data');
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const statsResponse = await maintenanceService.getMaintenanceStats();
      setStats(statsResponse.data);
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  // Form handlers
  const handleInputChange = (e, formType) => {
    const { name, value, type, checked } = e.target;
    const actualValue = type === 'checkbox' ? checked : value;

    switch (formType) {
      case 'create':
        setMaintenanceForm(prev => ({ ...prev, [name]: actualValue }));
        break;
      case 'complete':
        setCompletionForm(prev => ({ ...prev, [name]: actualValue }));
        break;
      case 'close':
        setClosureForm(prev => ({ ...prev, [name]: actualValue }));
        break;
      case 'revise':
        setRevisionForm(prev => ({ ...prev, [name]: actualValue }));
        break;
      default:
        break;
    }
  };

  // Action handlers
  const handleRequestMaintenance = async (e) => {
    e.preventDefault();
    setProcessing(true);
    setError('');

    try {
      const submitData = maintenanceFormHelpers.prepareCreateData(maintenanceForm);
      const response = await maintenanceService.createMaintenanceSchedule(submitData);
      
      if (response.data.success) {
        setSuccess('Maintenance request submitted successfully!');
        setShowRequestModal(false);
        setMaintenanceForm(MAINTENANCE_FORM_TEMPLATES.CREATE);
        fetchData();
        fetchStats();
      } else {
        setError(response.data.message || 'Failed to request maintenance');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to request maintenance');
      console.error('Maintenance request error:', err);
    } finally {
      setProcessing(false);
    }
  };

  const handleApproveMaintenance = async (scheduleId) => {
    setProcessing(true);
    setError('');

    try {
      const response = await maintenanceService.approveMaintenance(scheduleId);
      
      if (response.data.success) {
        setSuccess('Maintenance approved successfully!');
        fetchData();
        fetchStats();
      } else {
        setError(response.data.message || 'Failed to approve maintenance');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to approve maintenance');
      console.error('Approval error:', err);
    } finally {
      setProcessing(false);
    }
  };

  const handleStartMaintenance = async (scheduleId) => {
    setProcessing(true);
    setError('');

    try {
      const response = await maintenanceService.startMaintenance(scheduleId);
      
      if (response.data.success) {
        setSuccess('Maintenance started successfully!');
        fetchData();
        fetchStats();
      } else {
        setError(response.data.message || 'Failed to start maintenance');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to start maintenance');
      console.error('Start maintenance error:', err);
    } finally {
      setProcessing(false);
    }
  };

  const handleCompleteMaintenance = async (e) => {
    e.preventDefault();
    setProcessing(true);
    setError('');

    try {
      const submitData = maintenanceFormHelpers.prepareCompleteData(completionForm);
      const response = await maintenanceService.completeMaintenance(
        selectedMaintenance.scheduleId,
        submitData
      );
      
      if (response.data.success) {
        setSuccess('Maintenance completed successfully!');
        setShowCompleteModal(false);
        setSelectedMaintenance(null);
        setCompletionForm(MAINTENANCE_FORM_TEMPLATES.COMPLETE);
        fetchData();
        fetchStats();
      } else {
        setError(response.data.message || 'Failed to complete maintenance');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to complete maintenance');
      console.error('Completion error:', err);
    } finally {
      setProcessing(false);
    }
  };

  const handleCloseMaintenanceProcess = async (e) => {
    e.preventDefault();
    setProcessing(true);
    setError('');

    try {
      const response = await maintenanceService.closeMaintenanceProcess(
        selectedMaintenance.scheduleId,
        closureForm
      );
      
      if (response.data.success) {
        setSuccess('Maintenance process closed successfully!');
        setShowCloseModal(false);
        setSelectedMaintenance(null);
        setClosureForm(MAINTENANCE_FORM_TEMPLATES.CLOSE);
        fetchData();
        fetchStats();
      } else {
        setError(response.data.message || 'Failed to close maintenance process');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to close maintenance process');
      console.error('Closure error:', err);
    } finally {
      setProcessing(false);
    }
  };

  const handleReviseMaintenance = async (e) => {
    e.preventDefault();
    setProcessing(true);
    setError('');

    try {
      const submitData = maintenanceFormHelpers.prepareReviseData(revisionForm);
      const response = await maintenanceService.reviseMaintenance(
        selectedMaintenance.scheduleId,
        submitData
      );
      
      if (response.data.success) {
        setSuccess('Maintenance schedule revised successfully!');
        setShowReviseModal(false);
        setSelectedMaintenance(null);
        setRevisionForm(MAINTENANCE_FORM_TEMPLATES.REVISE);
        fetchData();
        fetchStats();
      } else {
        setError(response.data.message || 'Failed to revise maintenance');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to revise maintenance');
      console.error('Revision error:', err);
    } finally {
      setProcessing(false);
    }
  };

  const handleCancelMaintenance = async (scheduleId) => {
    if (!window.confirm('Are you sure you want to cancel this maintenance?')) {
      return;
    }

    setProcessing(true);
    setError('');

    try {
      const reason = prompt('Please provide a reason for cancellation:');
      if (!reason) return;

      const response = await maintenanceService.cancelMaintenance(scheduleId, reason);
      
      if (response.data.success) {
        setSuccess('Maintenance cancelled successfully!');
        fetchData();
        fetchStats();
      } else {
        setError(response.data.message || 'Failed to cancel maintenance');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel maintenance');
      console.error('Cancellation error:', err);
    } finally {
      setProcessing(false);
    }
  };

  // Delete maintenance handler
  const handleDeleteMaintenance = async (e) => {
    e.preventDefault();
    setProcessing(true);
    setError('');

    try {
      if (!deleteReason.trim()) {
        setError('Please provide a reason for deletion');
        return;
      }

      const response = await maintenanceService.deleteMaintenance(
        selectedMaintenance.scheduleId, 
        { deletionReason: deleteReason }
      );
      
      if (response.data.success) {
        setSuccess('Maintenance record deleted successfully!');
        setShowDeleteModal(false);
        setSelectedMaintenance(null);
        setDeleteReason('');
        fetchData();
        fetchStats();
      } else {
        setError(response.data.message || 'Failed to delete maintenance');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete maintenance');
      console.error('Deletion error:', err);
    } finally {
      setProcessing(false);
    }
  };

  // Modal handlers
  const handleViewDetails = (maintenance) => {
    setSelectedMaintenance(maintenance);
    setShowDetailsModal(true);
  };

  const handleOpenCompleteModal = (maintenance) => {
    setSelectedMaintenance(maintenance);
    setCompletionForm({
      ...MAINTENANCE_FORM_TEMPLATES.COMPLETE,
      actualCost: maintenance.estimatedCost || ''
    });
    setShowCompleteModal(true);
  };

  const handleOpenCloseModal = (maintenance) => {
    setSelectedMaintenance(maintenance);
    setClosureForm(MAINTENANCE_FORM_TEMPLATES.CLOSE);
    setShowCloseModal(true);
  };

  const handleOpenReviseModal = (maintenance) => {
    setSelectedMaintenance(maintenance);
    setRevisionForm({
      ...MAINTENANCE_FORM_TEMPLATES.REVISE,
      revisedDurationDays: maintenance.estimatedDurationDays || 1,
      revisedEstimatedCost: maintenance.estimatedCost || ''
    });
    setShowReviseModal(true);
  };

  const handleOpenDeleteModal = (maintenance) => {
    setSelectedMaintenance(maintenance);
    setDeleteReason('');
    setShowDeleteModal(true);
  };

  const toggleActionsDropdown = (scheduleId) => {
    setShowActionsDropdown(showActionsDropdown === scheduleId ? null : scheduleId);
  };

  // Filtering
  const filteredMaintenances = maintenances.filter(maintenance => {
    const matchesSearch = searchTerm === '' || 
      maintenance.assetName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      maintenance.assetCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      maintenance.description?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'All' || maintenance.status === statusFilter;
    const matchesType = typeFilter === 'All' || maintenance.type === typeFilter;
    const matchesPriority = priorityFilter === 'All' || maintenance.priority === priorityFilter;

    return matchesSearch && matchesStatus && matchesType && matchesPriority;
  });

  // Admin-only action availability checks
  const canDeleteMaintenance = (maintenance) => {
    // Backend only allows deletion of pending or cancelled maintenance
    return maintenance.status === MAINTENANCE_CONSTANTS.STATUS.PENDING || 
           maintenance.status === MAINTENANCE_CONSTANTS.STATUS.CANCELLED;
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="container mx-auto px-4 py-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Asset Maintenance Management</h1>
        <div className="flex space-x-4">
          <Button 
            variant="outline" 
            onClick={() => setShowStats(!showStats)}
          >
            {showStats ? 'Hide Stats' : 'View Stats'}
          </Button>
          <Button onClick={() => setShowRequestModal(true)}>
            Request Maintenance
          </Button>
        </div>
      </div>

      {/* Status Messages */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}
      
      {success && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
          {success}
        </div>
      )}

      {/* Statistics Panel */}
      {showStats && stats && (
        <div className="bg-white shadow-md rounded p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">Maintenance Statistics</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded">
              <div className="text-2xl font-bold text-blue-600">{stats.totalMaintenance}</div>
              <div className="text-sm text-blue-800">Total</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded">
              <div className="text-2xl font-bold text-green-600">{stats.completed}</div>
              <div className="text-sm text-green-800">Completed</div>
            </div>
            <div className="text-center p-4 bg-orange-50 rounded">
              <div className="text-2xl font-bold text-orange-600">{stats.inProgress}</div>
              <div className="text-sm text-orange-800">In Progress</div>
            </div>
            <div className="text-center p-4 bg-red-50 rounded">
              <div className="text-2xl font-bold text-red-600">{stats.overdue}</div>
              <div className="text-sm text-red-800">Overdue</div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-purple-50 rounded">
              <div className="text-2xl font-bold text-purple-600">{stats.awaitingClosure}</div>
              <div className="text-sm text-purple-800">Awaiting Closure</div>
            </div>
            <div className="text-center p-4 bg-indigo-50 rounded">
              <div className="text-2xl font-bold text-indigo-600">{stats.closed}</div>
              <div className="text-sm text-indigo-800">Process Closed</div>
            </div>
            <div className="text-center p-4 bg-yellow-50 rounded">
              <div className="text-2xl font-bold text-yellow-600">{stats.completionRate?.toFixed(1)}%</div>
              <div className="text-sm text-yellow-800">Completion Rate</div>
            </div>
            <div className="text-center p-4 bg-teal-50 rounded">
              <div className="text-2xl font-bold text-teal-600">{stats.closureRate?.toFixed(1)}%</div>
              <div className="text-sm text-teal-800">Closure Rate</div>
            </div>
          </div>
        </div>
      )}


      {/* Filters Section */}
      <div className="bg-white shadow-md rounded p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Filters</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Input
            label="Search"
            placeholder="Search by asset name, code, or description"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          
          <Select
            label="Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={MAINTENANCE_OPTIONS.STATUS}
          />

          <Select
            label="Type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            options={MAINTENANCE_OPTIONS.TYPE}
          />

          <Select
            label="Priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            options={MAINTENANCE_OPTIONS.PRIORITY}
          />
        </div>
      </div>

      {/* Results Count */}
      <div className="mb-4">
        <p className="text-gray-600">
          Showing {filteredMaintenances.length} of {maintenances.length} maintenance records
        </p>
      </div>

      {/* Maintenances Table */}
      <div className="bg-white shadow-md rounded overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Asset
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Scheduled Date
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Duration
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Estimated Cost
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Type
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Priority
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Progress
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredMaintenances.map((maintenance) => (
              <tr key={maintenance.scheduleId} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">
                    {maintenance.assetName}
                  </div>
                  <div className="text-sm text-gray-500">
                    {maintenance.assetCode}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {maintenance.scheduledDate ? new Date(maintenance.scheduledDate).toLocaleDateString() : 'N/A'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {maintenance.estimatedDurationDays} days
                  {maintenance.actualDurationDays && (
                    <div className="text-xs text-gray-500">
                      Actual: {maintenance.actualDurationDays} days
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {maintenance.estimatedCost ? `$${maintenance.estimatedCost}` : 'N/A'}
                  {maintenance.actualCost && (
                    <div className="text-xs text-gray-500">
                      Actual: ${maintenance.actualCost}
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${maintenanceHelpers.getTypeBadgeClass(maintenance.type)}`}>
                    {maintenance.type}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${maintenanceHelpers.getPriorityBadgeClass(maintenance.priority)}`}>
                    {maintenance.priority}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${maintenanceHelpers.getStatusBadgeClass(maintenance.status)}`}>
                    {maintenance.processStatus}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full" 
                      style={{ width: `${maintenance.progressPercentage}%` }}
                    ></div>
                  </div>
                  <div className="text-xs text-gray-500 mt-1">{maintenance.progressPercentage}%</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <div className="relative">
                    <button
                      ref={el => actionButtonRefs.current[maintenance.scheduleId] = el}
                      onClick={() => toggleActionsDropdown(maintenance.scheduleId)}
                      className="text-indigo-600 hover:text-indigo-900 font-medium"
                    >
                      Actions ▼
                    </button>
                    
                    {showActionsDropdown === maintenance.scheduleId && (
                      <div 
                        ref={el => dropdownRefs.current[maintenance.scheduleId] = el}
                        className={`absolute right-0 w-48 bg-white rounded-md shadow-lg z-50 border border-gray-200 ${
                          shouldOpenUpwards(maintenance.scheduleId) ? 'bottom-full mb-1' : 'top-full mt-1'
                        }`}
                      >
                        <div className="py-1">
                          <button
                            onClick={() => {
                              handleViewDetails(maintenance);
                              setShowActionsDropdown(null);
                            }}
                            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          >
                            📋 View Details
                          </button>
                          
                          {maintenance.status === MAINTENANCE_CONSTANTS.STATUS.PENDING && (
                            <button
                              onClick={() => {
                                handleApproveMaintenance(maintenance.scheduleId);
                                setShowActionsDropdown(null);
                              }}
                              className="block w-full text-left px-4 py-2 text-sm text-green-600 hover:bg-gray-100"
                              disabled={processing}
                            >
                              ✅ Approve
                            </button>
                          )}
                          
                          {(maintenance.status === MAINTENANCE_CONSTANTS.STATUS.APPROVED || 
                            maintenance.status === MAINTENANCE_CONSTANTS.STATUS.SCHEDULED) && (
                            <button
                              onClick={() => {
                                handleStartMaintenance(maintenance.scheduleId);
                                setShowActionsDropdown(null);
                              }}
                              className="block w-full text-left px-4 py-2 text-sm text-blue-600 hover:bg-gray-100"
                              disabled={processing}
                            >
                              🚀 Start
                            </button>
                          )}
                          
                          {(maintenance.status === MAINTENANCE_CONSTANTS.STATUS.IN_PROGRESS || 
                            maintenance.status === MAINTENANCE_CONSTANTS.STATUS.SCHEDULED) && (
                            <button
                              onClick={() => {
                                handleOpenCompleteModal(maintenance);
                                setShowActionsDropdown(null);
                              }}
                              className="block w-full text-left px-4 py-2 text-sm text-green-600 hover:bg-gray-100"
                              disabled={processing}
                            >
                              ✅ Complete
                            </button>
                          )}
                          
                          {maintenance.status === MAINTENANCE_CONSTANTS.STATUS.COMPLETED && (
                            <button
                              onClick={() => {
                                handleOpenCloseModal(maintenance);
                                setShowActionsDropdown(null);
                              }}
                              className="block w-full text-left px-4 py-2 text-sm text-purple-600 hover:bg-gray-100"
                              disabled={processing}
                            >
                              🔒 Close Process
                            </button>
                          )}
                          
                          {(maintenance.status === MAINTENANCE_CONSTANTS.STATUS.APPROVED || 
                            maintenance.status === MAINTENANCE_CONSTANTS.STATUS.SCHEDULED ||
                            maintenance.status === MAINTENANCE_CONSTANTS.STATUS.IN_PROGRESS) && (
                            <button
                              onClick={() => {
                                handleOpenReviseModal(maintenance);
                                setShowActionsDropdown(null);
                              }}
                              className="block w-full text-left px-4 py-2 text-sm text-orange-600 hover:bg-gray-100"
                              disabled={processing}
                            >
                              📝 Revise
                            </button>
                          )}
                          
                          {(maintenance.status === MAINTENANCE_CONSTANTS.STATUS.PENDING || 
                            maintenance.status === MAINTENANCE_CONSTANTS.STATUS.APPROVED ||
                            maintenance.status === MAINTENANCE_CONSTANTS.STATUS.SCHEDULED) && (
                            <button
                              onClick={() => {
                                handleCancelMaintenance(maintenance.scheduleId);
                                setShowActionsDropdown(null);
                              }}
                              className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                              disabled={processing}
                            >
                              ❌ Cancel
                            </button>
                          )}
                          
                          {/* DELETE OPTION - Only for PENDING or CANCELLED maintenance records (backend restriction) */}
                          {(maintenance.status === MAINTENANCE_CONSTANTS.STATUS.PENDING || 
                            maintenance.status === MAINTENANCE_CONSTANTS.STATUS.CANCELLED) && (
                            <button
                              onClick={() => {
                                handleOpenDeleteModal(maintenance);
                                setShowActionsDropdown(null);
                              }}
                              className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100 border-t border-gray-200 font-semibold"
                              disabled={processing}
                            >
                              🗑️ Delete Record
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredMaintenances.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No maintenance records found</p>
            <p className="text-gray-400 mt-2">
              {maintenances.length === 0 ? 'No maintenance requests have been made yet' : 'No records match your search criteria'}
            </p>
          </div>
        )}
      </div>

      {/* Request Maintenance Modal */}
      <Modal
        isOpen={showRequestModal}
        onClose={() => setShowRequestModal(false)}
        title="Request Maintenance"
        size="lg"
      >
        <form onSubmit={handleRequestMaintenance} className="space-y-4">
          <Select
            label="Asset"
            name="assetId"
            value={maintenanceForm.assetId}
            onChange={(e) => handleInputChange(e, 'create')}
            required
            options={assets.map(asset => ({
              value: asset.assetId || asset.id,
              label: `${asset.assetName || asset.name} (${asset.assetCode || asset.code})`
            }))}
            placeholder="Select an asset for maintenance"
          />

          <Input
            label="Scheduled Date"
            name="scheduledDate"
            type="date"
            value={maintenanceForm.scheduledDate}
            onChange={(e) => handleInputChange(e, 'create')}
            required
          />

          <Input
            label="Estimated Duration (Days)"
            name="estimatedDurationDays"
            type="number"
            min="1"
            max="365"
            value={maintenanceForm.estimatedDurationDays}
            onChange={(e) => handleInputChange(e, 'create')}
            required
          />

          <Input
            label="Estimated Cost"
            name="estimatedCost"
            type="number"
            step="0.01"
            value={maintenanceForm.estimatedCost}
            onChange={(e) => handleInputChange(e, 'create')}
            placeholder="Enter estimated cost"
            required
          />

          <Select
            label="Maintenance Type"
            name="type"
            value={maintenanceForm.type}
            onChange={(e) => handleInputChange(e, 'create')}
            required
            options={MAINTENANCE_OPTIONS.TYPE.filter(opt => opt.value !== 'All')}
          />

          <Select
            label="Priority"
            name="priority"
            value={maintenanceForm.priority}
            onChange={(e) => handleInputChange(e, 'create')}
            required
            options={MAINTENANCE_OPTIONS.PRIORITY.filter(opt => opt.value !== 'All')}
          />

          <Input
            label="Description"
            name="description"
            value={maintenanceForm.description}
            onChange={(e) => handleInputChange(e, 'create')}
            multiline
            rows={3}
            placeholder="Describe the maintenance required"
            required
          />

          <div className="flex justify-end space-x-4 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowRequestModal(false)}
              disabled={processing}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={processing}
            >
              {processing ? 'Submitting...' : 'Request Maintenance'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Complete Maintenance Modal */}
      <Modal
        isOpen={showCompleteModal}
        onClose={() => setShowCompleteModal(false)}
        title="Complete Maintenance"
        size="lg"
      >
        {selectedMaintenance && (
          <form onSubmit={handleCompleteMaintenance} className="space-y-4">
            <Input
              label="Actual Completion Date"
              name="actualCompletionDate"
              type="date"
              value={completionForm.actualCompletionDate}
              onChange={(e) => handleInputChange(e, 'complete')}
              required
            />

            <Input
              label="Actual Cost"
              name="actualCost"
              type="number"
              step="0.01"
              value={completionForm.actualCost}
              onChange={(e) => handleInputChange(e, 'complete')}
              placeholder="Enter actual cost"
              required
            />

            <Input
              label="Actions Performed"
              name="actionsPerformed"
              value={completionForm.actionsPerformed}
              onChange={(e) => handleInputChange(e, 'complete')}
              multiline
              rows={3}
              placeholder="Describe the actions performed during maintenance"
              required
            />

            <div className="flex justify-end space-x-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCompleteModal(false)}
                disabled={processing}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={processing}
              >
                {processing ? 'Completing...' : 'Complete Maintenance'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Close Maintenance Process Modal */}
      <Modal
        isOpen={showCloseModal}
        onClose={() => setShowCloseModal(false)}
        title="Close Maintenance Process"
        size="lg"
      >
        {selectedMaintenance && (
          <form onSubmit={handleCloseMaintenanceProcess} className="space-y-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded p-4">
              <h4 className="font-semibold text-yellow-800">Process Closure</h4>
              <p className="text-yellow-700 text-sm mt-1">
                Closing the maintenance process will finalize all documentation and mark this maintenance as fully processed.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="qualityVerified"
                  name="qualityVerified"
                  checked={closureForm.qualityVerified}
                  onChange={(e) => handleInputChange(e, 'close')}
                  className="mr-2"
                  required
                />
                <label htmlFor="qualityVerified" className="text-sm font-medium">
                  Quality work verified and approved
                </label>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="documentationComplete"
                  name="documentationComplete"
                  checked={closureForm.documentationComplete}
                  onChange={(e) => handleInputChange(e, 'close')}
                  className="mr-2"
                  required
                />
                <label htmlFor="documentationComplete" className="text-sm font-medium">
                  All documentation completed and filed
                </label>
              </div>
            </div>

            <Input
              label="Closure Notes"
              name="closureNotes"
              value={closureForm.closureNotes}
              onChange={(e) => handleInputChange(e, 'close')}
              multiline
              rows={3}
              placeholder="Add any final notes or comments about the maintenance process..."
            />

            <div className="flex justify-end space-x-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCloseModal(false)}
                disabled={processing}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={processing || !closureForm.qualityVerified || !closureForm.documentationComplete}
              >
                {processing ? 'Closing...' : 'Close Process'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Revise Maintenance Modal */}
      <Modal
        isOpen={showReviseModal}
        onClose={() => setShowReviseModal(false)}
        title="Revise Maintenance Schedule"
        size="lg"
      >
        {selectedMaintenance && (
          <form onSubmit={handleReviseMaintenance} className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded p-4">
              <h4 className="font-semibold text-blue-800">Schedule Revision</h4>
              <p className="text-blue-700 text-sm mt-1">
                Revise the maintenance schedule if there are changes to duration, cost, or schedule date.
              </p>
            </div>

            <Input
              label="New Scheduled Date (Optional)"
              name="newScheduledDate"
              type="date"
              value={revisionForm.newScheduledDate}
              onChange={(e) => handleInputChange(e, 'revise')}
            />

            <Input
              label="Revised Duration (Days)"
              name="revisedDurationDays"
              type="number"
              min="1"
              max="365"
              value={revisionForm.revisedDurationDays}
              onChange={(e) => handleInputChange(e, 'revise')}
              required
            />

            <Input
              label="Revised Estimated Cost (Optional)"
              name="revisedEstimatedCost"
              type="number"
              step="0.01"
              value={revisionForm.revisedEstimatedCost}
              onChange={(e) => handleInputChange(e, 'revise')}
              placeholder="Enter revised estimated cost"
            />

            <Input
              label="Revision Reason"
              name="revisionReason"
              value={revisionForm.revisionReason}
              onChange={(e) => handleInputChange(e, 'revise')}
              multiline
              rows={3}
              placeholder="Explain why this revision is needed..."
              required
            />

            <div className="flex justify-end space-x-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowReviseModal(false)}
                disabled={processing}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={processing}
              >
                {processing ? 'Revising...' : 'Revise Schedule'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete Maintenance Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete Maintenance Record"
        size="md"
      >
        {selectedMaintenance && (
          <form onSubmit={handleDeleteMaintenance} className="space-y-4">
            <div className="bg-red-50 border border-red-200 rounded p-4">
              <h4 className="font-semibold text-red-800">⚠️ Delete Maintenance Record</h4>
              <p className="text-red-700 text-sm mt-1">
                This action cannot be undone. This will permanently delete the maintenance record for <strong>{selectedMaintenance.assetName}</strong>.
              </p>
            </div>

            <Input
              label="Reason for Deletion"
              name="deleteReason"
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              multiline
              rows={3}
              placeholder="Please explain why you are deleting this maintenance record..."
              required
            />

            <div className="flex justify-end space-x-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowDeleteModal(false)}
                disabled={processing}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="danger"
                disabled={processing || !deleteReason.trim()}
              >
                {processing ? 'Deleting...' : 'Delete Record'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Maintenance Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title="Maintenance Details"
        size="xl"
      >
        {selectedMaintenance && (
          <div className="max-h-96 overflow-y-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-1">
              <div>
                <h4 className="font-semibold text-sm">Asset:</h4>
                <p className="mb-2 text-sm">{selectedMaintenance.assetName}</p>
                <p className="text-xs text-gray-600">{selectedMaintenance.assetCode}</p>
              </div>
              <div>
                <h4 className="font-semibold text-sm">Status:</h4>
                <p className="mb-2">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${maintenanceHelpers.getStatusBadgeClass(selectedMaintenance.status)}`}>
                    {selectedMaintenance.processStatus}
                  </span>
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-sm">Type:</h4>
                <p className="mb-2">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${maintenanceHelpers.getTypeBadgeClass(selectedMaintenance.type)}`}>
                    {selectedMaintenance.type}
                  </span>
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-sm">Priority:</h4>
                <p className="mb-2">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${maintenanceHelpers.getPriorityBadgeClass(selectedMaintenance.priority)}`}>
                    {selectedMaintenance.priority}
                  </span>
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-sm">Scheduled Date:</h4>
                <p className="mb-2 text-sm">
                  {selectedMaintenance.scheduledDate ? 
                    new Date(selectedMaintenance.scheduledDate).toLocaleDateString() : 'N/A'
                  }
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-sm">Estimated Duration:</h4>
                <p className="mb-2 text-sm">{selectedMaintenance.estimatedDurationDays} days</p>
              </div>
              {selectedMaintenance.estimatedCompletionDate && (
                <div>
                  <h4 className="font-semibold text-sm">Estimated Completion:</h4>
                  <p className="mb-2 text-sm">
                    {new Date(selectedMaintenance.estimatedCompletionDate).toLocaleDateString()}
                  </p>
                </div>
              )}
              {selectedMaintenance.actualCompletionDate && (
                <div>
                  <h4 className="font-semibold text-sm">Actual Completion:</h4>
                  <p className="mb-2 text-sm">
                    {new Date(selectedMaintenance.actualCompletionDate).toLocaleDateString()}
                  </p>
                </div>
              )}
              {selectedMaintenance.closureDate && (
                <div>
                  <h4 className="font-semibold text-sm">Process Closed:</h4>
                  <p className="mb-2 text-sm">
                    {new Date(selectedMaintenance.closureDate).toLocaleDateString()}
                  </p>
                </div>
              )}
              <div>
                <h4 className="font-semibold text-sm">Estimated Cost:</h4>
                <p className="mb-2 text-sm">{selectedMaintenance.estimatedCost ? `$${selectedMaintenance.estimatedCost}` : 'N/A'}</p>
              </div>
              {selectedMaintenance.actualCost && (
                <div>
                  <h4 className="font-semibold text-sm">Actual Cost:</h4>
                  <p className="mb-2 text-sm">{`$${selectedMaintenance.actualCost}`}</p>
                  {selectedMaintenance.costVariance && (
                    <p className="text-xs text-gray-600">
                      Variance: {selectedMaintenance.costVariancePercentage}
                    </p>
                  )}
                </div>
              )}
              <div>
                <h4 className="font-semibold text-sm">Requested By:</h4>
                <p className="mb-2 text-sm">{selectedMaintenance.requestedBy}</p>
              </div>
              {selectedMaintenance.approvedBy && (
                <div>
                  <h4 className="font-semibold text-sm">Approved By:</h4>
                  <p className="mb-2 text-sm">{selectedMaintenance.approvedBy}</p>
                </div>
              )}
              {selectedMaintenance.completedBy && (
                <div>
                  <h4 className="font-semibold text-sm">Completed By:</h4>
                  <p className="mb-2 text-sm">{selectedMaintenance.completedBy}</p>
                </div>
              )}
              {selectedMaintenance.closedBy && (
                <div>
                  <h4 className="font-semibold text-sm">Closed By:</h4>
                  <p className="mb-2 text-sm">{selectedMaintenance.closedBy}</p>
                </div>
              )}
              <div className="col-span-2">
                <h4 className="font-semibold text-sm">Description:</h4>
                <p className="mb-2 text-sm">{selectedMaintenance.description || 'No description provided'}</p>
              </div>
              {selectedMaintenance.actionsPerformed && (
                <div className="col-span-2">
                  <h4 className="font-semibold text-sm">Actions Performed:</h4>
                  <p className="mb-2 text-sm">{selectedMaintenance.actionsPerformed}</p>
                </div>
              )}
              {selectedMaintenance.closureNotes && (
                <div className="col-span-2">
                  <h4 className="font-semibold text-sm">Closure Notes:</h4>
                  <p className="mb-2 text-sm">{selectedMaintenance.closureNotes}</p>
                </div>
              )}
              <div className="col-span-2">
                <h4 className="font-semibold text-sm">Progress:</h4>
                <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                  <div 
                    className="bg-blue-600 h-2 rounded-full" 
                    style={{ width: `${selectedMaintenance.progressPercentage}%` }}
                  ></div>
                </div>
                <p className="text-xs text-gray-600 mt-1">{selectedMaintenance.progressPercentage}% complete</p>
              </div>
              {selectedMaintenance.isOverdue && (
                <div className="col-span-2">
                  <p className="text-red-500 font-semibold text-sm">⚠️ This maintenance is overdue!</p>
                </div>
              )}
              {selectedMaintenance.isAwaitingClosure && (
                <div className="col-span-2">
                  <p className="text-orange-500 font-semibold text-sm">⏳ This maintenance is awaiting process closure</p>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AssetMaintenance;
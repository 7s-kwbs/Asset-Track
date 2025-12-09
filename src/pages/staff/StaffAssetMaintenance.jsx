// src/pages/staff/StaffAssetMaintenance.jsx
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

const StaffAssetMaintenance = () => {
  const { user } = useContext(AuthContext);
  const [maintenances, setMaintenances] = useState([]);
  const [assignedAssets, setAssignedAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Modal states
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  
  const [selectedMaintenance, setSelectedMaintenance] = useState(null);
  const [showActionsDropdown, setShowActionsDropdown] = useState(null);
  
  // Stats state
  const [stats, setStats] = useState(null);
  const [showStats, setShowStats] = useState(false);

  // Form states
  const [maintenanceForm, setMaintenanceForm] = useState(MAINTENANCE_FORM_TEMPLATES.CREATE);
  const [completionForm, setCompletionForm] = useState(MAINTENANCE_FORM_TEMPLATES.COMPLETE);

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
    const spaceAbove = rect.top;
    const dropdownHeight = 150; // Smaller dropdown for fewer actions
    
    return spaceBelow < dropdownHeight && spaceAbove > spaceBelow;
  };

  // Get dropdown position
  const getDropdownPosition = (scheduleId) => {
    const button = actionButtonRefs.current[scheduleId];
    if (!button) return { top: 0, left: 0 };
    
    const rect = button.getBoundingClientRect();
    const opensUpwards = shouldOpenUpwards(scheduleId);
    
    return {
      top: opensUpwards 
        ? rect.top - 150 + window.scrollY
        : rect.bottom + window.scrollY,
      left: rect.right - 192 + window.scrollX,
      opensUpwards
    };
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch assets assigned to the current staff member
      const assetsResponse = await assetService.getMyAssets();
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
      setAssignedAssets(assetsData);

      // Fetch maintenance schedules for assets assigned to the staff member
      try {
        // Try to get maintenance where staff is the requester or assigned to
        const allMaintenanceResponse = await maintenanceService.getAllMaintenanceSchedules();
        let allMaintenance = [];
        
        if (Array.isArray(allMaintenanceResponse.data)) {
          allMaintenance = allMaintenanceResponse.data;
        } else if (allMaintenanceResponse.data && Array.isArray(allMaintenanceResponse.data.maintenances)) {
          allMaintenance = allMaintenanceResponse.data.maintenances;
        } else if (allMaintenanceResponse.data && Array.isArray(allMaintenanceResponse.data.items)) {
          allMaintenance = allMaintenanceResponse.data.items;
        } else if (allMaintenanceResponse.data && Array.isArray(allMaintenanceResponse.data.data)) {
          allMaintenance = allMaintenanceResponse.data.data;
        }
        
        // Filter maintenance for:
        // 1. Assets assigned to this user
        // 2. Maintenance requested by this user
        const myMaintenance = allMaintenance.filter(maintenance => {
          const isMyAsset = assetsData.some(asset => 
            asset.assetId === maintenance.assetId || 
            asset.id === maintenance.assetId
          );
          const isMyRequest = maintenance.requestedByUserId === user.userId;
          
          return isMyAsset || isMyRequest;
        });
        
        // Format maintenance data for display
        const formattedMaintenances = myMaintenance.map(maintenance => 
          maintenanceFormHelpers.formatMaintenanceData(maintenance)
        );
        
        setMaintenances(formattedMaintenances);

      } catch (maintenanceError) {
        console.error("Error fetching maintenance data:", maintenanceError);
        setMaintenances([]);
      }

    } catch (err) {
      setError('Failed to load data');
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      // Calculate basic stats from maintenances data
      const statsData = {
        totalMaintenance: maintenances.length,
        completed: maintenances.filter(m => m.status === MAINTENANCE_CONSTANTS.STATUS.COMPLETED || m.status === MAINTENANCE_CONSTANTS.STATUS.CLOSED).length,
        inProgress: maintenances.filter(m => m.status === MAINTENANCE_CONSTANTS.STATUS.IN_PROGRESS).length,
        pending: maintenances.filter(m => m.status === MAINTENANCE_CONSTANTS.STATUS.PENDING).length,
        overdue: maintenances.filter(m => m.isOverdue).length,
        completionRate: maintenances.length > 0 ? 
          (maintenances.filter(m => m.status === MAINTENANCE_CONSTANTS.STATUS.COMPLETED || m.status === MAINTENANCE_CONSTANTS.STATUS.CLOSED).length / maintenances.length * 100) : 0
      };
      setStats(statsData);
    } catch (err) {
      console.error('Error calculating stats:', err);
    }
  };

  // Update stats when maintenances change
  useEffect(() => {
    if (maintenances.length > 0) {
      fetchStats();
    }
  }, [maintenances]);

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

  const handleStartMaintenance = async (scheduleId) => {
    setProcessing(true);
    setError('');

    try {
      const response = await maintenanceService.startMaintenance(scheduleId);
      
      if (response.data.success) {
        setSuccess('Maintenance started successfully!');
        fetchData();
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

  // Staff-specific action checks
  const canStart = (maintenance) => {
    const allowedStatuses = [
      MAINTENANCE_CONSTANTS.STATUS.APPROVED,
      MAINTENANCE_CONSTANTS.STATUS.SCHEDULED
    ];
    // Staff can start maintenance if they requested it
    return allowedStatuses.includes(maintenance.status) && 
           maintenance.requestedByUserId === user.userId;
  };

  const canComplete = (maintenance) => {
    const allowedStatuses = [
      MAINTENANCE_CONSTANTS.STATUS.IN_PROGRESS,
      MAINTENANCE_CONSTANTS.STATUS.SCHEDULED
    ];
    // Staff can complete maintenance if they requested it
    return allowedStatuses.includes(maintenance.status) && 
           maintenance.requestedByUserId === user.userId;
  };

  const canCancel = (maintenance) => {
    const allowedStatuses = [
      MAINTENANCE_CONSTANTS.STATUS.PENDING,
      MAINTENANCE_CONSTANTS.STATUS.APPROVED,
      MAINTENANCE_CONSTANTS.STATUS.SCHEDULED
    ];
    // Staff can only cancel maintenance they requested
    return allowedStatuses.includes(maintenance.status) && 
           maintenance.requestedByUserId === user.userId;
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="container mx-auto px-4 py-4">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">My Asset Maintenance</h1>
          <p className="text-gray-600">Manage maintenance for your assigned assets</p>
        </div>
        <div className="flex space-x-4">
          <Button 
            variant="outline" 
            onClick={() => setShowStats(!showStats)}
          >
            {showStats ? 'Hide Stats' : 'View Stats'}
          </Button>
          <Button 
            onClick={() => setShowRequestModal(true)}
            disabled={assignedAssets.length === 0}
          >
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

      {assignedAssets.length === 0 && (
        <div className="bg-blue-100 border border-blue-400 text-blue-700 px-4 py-3 rounded mb-4">
          You don't have any assets assigned to you. Contact your department head to get assets assigned.
        </div>
      )}

      {/* Statistics Panel */}
      {showStats && stats && (
        <div className="bg-white shadow-md rounded p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">My Maintenance Statistics</h2>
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
          <div className="mt-4 grid grid-cols-2 md:grid-cols-2 gap-4">
            <div className="text-center p-4 bg-yellow-50 rounded">
              <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
              <div className="text-sm text-yellow-800">Pending Approval</div>
            </div>
            <div className="text-center p-4 bg-teal-50 rounded">
              <div className="text-2xl font-bold text-teal-600">{stats.completionRate?.toFixed(1)}%</div>
              <div className="text-sm text-teal-800">Completion Rate</div>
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
          Showing {filteredMaintenances.length} of {maintenances.length} maintenance records for your assets
        </p>
      </div>

      {/* Maintenances Table */}
      <div className="bg-white shadow-md rounded overflow-hidden" style={{ position: 'relative' }}>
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
            {filteredMaintenances.map((maintenance) => {
              const dropdownPosition = getDropdownPosition(maintenance.scheduleId);
              
              return (
                <tr key={maintenance.scheduleId} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {maintenance.assetName}
                    </div>
                    <div className="text-sm text-gray-500">
                      {maintenance.assetCode}
                    </div>
                    {maintenance.requestedByUserId === user.userId && (
                      <div className="text-xs text-blue-600 font-semibold mt-1">📌 My Request</div>
                    )}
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
                    <div className="relative inline-block">
                      <button
                        ref={el => actionButtonRefs.current[maintenance.scheduleId] = el}
                        onClick={() => toggleActionsDropdown(maintenance.scheduleId)}
                        className="text-indigo-600 hover:text-indigo-900 font-medium px-3 py-1 rounded border border-gray-300 bg-white hover:bg-gray-50"
                      >
                        Actions ▼
                      </button>
                      
                      {showActionsDropdown === maintenance.scheduleId && (
                        <div 
                          ref={el => dropdownRefs.current[maintenance.scheduleId] = el}
                          className="fixed bg-white rounded-md shadow-lg z-50 border border-gray-200 min-w-48"
                          style={{
                            top: dropdownPosition.top,
                            left: dropdownPosition.left,
                            maxHeight: '200px',
                            overflowY: 'auto'
                          }}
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
                            
                            {canStart(maintenance) && (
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
                            
                            {canComplete(maintenance) && (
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
                            
                            {canCancel(maintenance) && (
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
                          </div>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {filteredMaintenances.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-400 text-6xl mb-4">🔧</div>
            <p className="text-gray-500 text-lg">No maintenance records found</p>
            <p className="text-gray-400 mt-2">
              {maintenances.length === 0 
                ? 'No maintenance requests have been made for your assigned assets' 
                : 'No records match your search criteria'
              }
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
            options={assignedAssets.map(asset => ({
              value: asset.assetId || asset.id,
              label: `${asset.assetName || asset.name} (${asset.assetCode || asset.code})`
            }))}
            placeholder="Select an asset from your assigned assets"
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
              <div>
                <h4 className="font-semibold text-sm">Estimated Cost:</h4>
                <p className="mb-2 text-sm">{selectedMaintenance.estimatedCost ? `$${selectedMaintenance.estimatedCost}` : 'N/A'}</p>
              </div>
              {selectedMaintenance.actualCost && (
                <div>
                  <h4 className="font-semibold text-sm">Actual Cost:</h4>
                  <p className="mb-2 text-sm">{`$${selectedMaintenance.actualCost}`}</p>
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
              {selectedMaintenance.requestedByUserId === user.userId && (
                <div className="col-span-2">
                  <p className="text-blue-500 font-semibold text-sm">📌 You requested this maintenance</p>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default StaffAssetMaintenance;
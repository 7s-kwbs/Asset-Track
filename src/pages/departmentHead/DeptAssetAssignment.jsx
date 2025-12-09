import React, { useState, useEffect, useContext } from 'react';
import { toast } from 'react-toastify';
import { AuthContext } from '../../context/AuthContext';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { assetService } from '../../services/assetService';
import { deptHeadService } from '../../services/deptHeadService';
import { assignmentService } from '../../services/assignmentService';

const DeptAssetAssignment = () => {
  const { user } = useContext(AuthContext);
  const [assignments, setAssignments] = useState([]);
  const [availableAssets, setAvailableAssets] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState(null);

  // Assignment form state
  const [assignmentForm, setAssignmentForm] = useState({
    assetId: '',
    userId: '',
    remarks: ''
  });

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Fetch available assets, users, and current assignments
  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');

      if (!user?.departmentId) {
        toast.error('Department information not available');
        return;
      }

      const [assetsResponse, usersResponse, assignmentsResponse] = await Promise.all([
        assetService.getDepartmentAssets(),
        deptHeadService.getDepartmentUsers(user.departmentId),
        deptHeadService.getDepartmentAssignments()
      ]);

      // Process assets response
      let assetsData = [];
      if (assetsResponse?.data?.success && Array.isArray(assetsResponse.data.data)) {
        assetsData = assetsResponse.data.data;
      } else if (Array.isArray(assetsResponse?.data)) {
        assetsData = assetsResponse.data;
      } else if (Array.isArray(assetsResponse)) {
        assetsData = assetsResponse;
      }

      // Filter for available assets only
      const availableAssets = assetsData.filter(asset => 
        asset.status === 'Available' || 
        asset.status === 'Approved' ||
        !asset.assignedToUser
      );

      // Process users response
      let usersData = [];
      if (Array.isArray(usersResponse)) {
        usersData = usersResponse;
      } else if (usersResponse?.data?.success && Array.isArray(usersResponse.data.data)) {
        usersData = usersResponse.data.data;
      } else if (Array.isArray(usersResponse?.data)) {
        usersData = usersResponse.data;
      }

      // Process assignments response
      let assignmentsData = [];
      if (Array.isArray(assignmentsResponse)) {
        assignmentsData = assignmentsResponse;
      } else if (assignmentsResponse?.data?.success && Array.isArray(assignmentsResponse.data.data)) {
        assignmentsData = assignmentsResponse.data.data;
      } else if (Array.isArray(assignmentsResponse?.data)) {
        assignmentsData = assignmentsResponse.data;
      }

      // Enrich assignments with additional data
      const enrichedAssignments = assignmentsData.map(assignment => {
        const asset = assetsData.find(a => a.assetId === assignment.assetId);
        const user = usersData.find(u => 
          u.userId === assignment.userId || u.id === assignment.userId
        );

        return {
          ...assignment,
          asset: asset || null,
          user: user || null,
          assetName: asset ? asset.assetName : 'Unknown Asset',
          assetCode: asset ? asset.assetCode : 'N/A',
          userName: user ? (user.fullName || user.userName) : assignment.assignedToUsername,
          userEmail: user ? user.email : assignment.assignedToUsername,
          assignmentDate: assignment.assignedDate,
          status: 'Active'
        };
      });

      setAvailableAssets(availableAssets);
      setUsers(usersData);
      setAssignments(enrichedAssignments);

    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Error loading department data';
      setError(errorMsg);
      console.error('Error fetching department data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.departmentId) {
      fetchData();
    }
  }, [user]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setAssignmentForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAssignAsset = async (e) => {
    e.preventDefault();
    setAssigning(true);
    setError('');

    try {
      const response = await assignmentService.assignAsset(assignmentForm);
      
      if (response.data?.success) {
        setSuccess('Asset assigned successfully!');
        setShowAssignModal(false);
        
        // Reset form
        setAssignmentForm({
          assetId: '',
          userId: '',
          remarks: ''
        });

        // Refresh data
        await fetchData();
        setTimeout(() => setSuccess(''), 3000);
      } else {
        throw new Error(response.data?.message || 'Failed to assign asset');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Error assigning asset';
      setError(errorMsg);
    } finally {
      setAssigning(false);
    }
  };

  const handleUnassignAsset = async (assignmentId) => {
    if (!window.confirm('Are you sure you want to unassign this asset?')) {
      return;
    }

    try {
      const response = await assignmentService.unassignAsset(assignmentId);
      
      if (response.data?.success) {
        setSuccess('Asset unassigned successfully!');
        await fetchData();
        setTimeout(() => setSuccess(''), 3000);
      } else {
        throw new Error(response.data?.message || 'Failed to unassign asset');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Error unassigning asset';
      setError(errorMsg);
    }
  };

  const handleViewDetails = (assignment) => {
    setSelectedAssignment(assignment);
    setShowDetailsModal(true);
  };

  // Helper functions for data display
  const getAssetName = (assignment) => {
    return assignment.assetName || 'Unknown Asset';
  };

  const getAssetCode = (assignment) => {
    return assignment.assetCode || 'N/A';
  };

  const getUserName = (assignment) => {
    return assignment.userName || assignment.assignedToUsername || 'Unknown User';
  };

  const getUserEmail = (assignment) => {
    return assignment.userEmail || assignment.assignedToUsername || 'N/A';
  };

  const getAssignmentDate = (assignment) => {
    return assignment.assignmentDate || assignment.assignedDate;
  };

  const filteredAssignments = assignments.filter(assignment => {
    // Search filter
    const matchesSearch = searchTerm === '' || 
      getAssetName(assignment).toLowerCase().includes(searchTerm.toLowerCase()) ||
      getAssetCode(assignment).toLowerCase().includes(searchTerm.toLowerCase()) ||
      getUserName(assignment).toLowerCase().includes(searchTerm.toLowerCase()) ||
      getUserEmail(assignment).toLowerCase().includes(searchTerm.toLowerCase());

    // Status filter
    const matchesStatus = statusFilter === 'All' || (assignment.status || 'Active') === statusFilter;

    return matchesSearch && matchesStatus;
  });

  if (loading) return <LoadingSpinner />;

  return (
    <div className="container mx-auto px-4 py-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Department Asset Assignment</h1>
        <Button 
          onClick={() => setShowAssignModal(true)}
          disabled={availableAssets.length === 0 || users.length === 0}
        >
          Assign New Asset
        </Button>
      </div>

      {/* Status Messages */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 whitespace-pre-line">
          {error}
        </div>
      )}
      
      {success && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
          {success}
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
          <div className="text-sm font-medium text-gray-600">Available Assets</div>
          <div className="text-2xl font-bold text-gray-800">{availableAssets.length}</div>
        </div>
        <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
          <div className="text-sm font-medium text-gray-600">Department Users</div>
          <div className="text-2xl font-bold text-gray-800">{users.length}</div>
        </div>
        <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
          <div className="text-sm font-medium text-gray-600">Active Assignments</div>
          <div className="text-2xl font-bold text-gray-800">{assignments.length}</div>
        </div>
        <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
          <div className="text-sm font-medium text-gray-600">Ready to Assign</div>
          <div className="text-2xl font-bold text-green-600">
            {availableAssets.length > 0 && users.length > 0 ? 'Yes' : 'No'}
          </div>
        </div>
      </div>

      {/* Filters Section */}
      <div className="bg-white shadow-md rounded p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Filters</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Search"
            placeholder="Search by asset name, code, or user name"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          
          <Select
            label="Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'All', label: 'All' },
              { value: 'Active', label: 'Active' },
              { value: 'Completed', label: 'Completed' },
              { value: 'Pending', label: 'Pending' }
            ]}
          />
        </div>
      </div>

      {/* Results Count */}
      <div className="mb-4">
        <p className="text-gray-600">
          Showing {filteredAssignments.length} of {assignments.length} assignments
        </p>
      </div>

      {/* Assignments Table */}
      <div className="bg-white shadow-md rounded overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Asset
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Assigned To
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Assignment Date
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredAssignments.map((assignment, index) => (
              <tr key={assignment.assignmentId || index} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">
                    {getAssetName(assignment)}
                  </div>
                  <div className="text-sm text-gray-500">
                    {getAssetCode(assignment)}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">
                    {getUserName(assignment)}
                  </div>
                  <div className="text-sm text-gray-500">
                    {getUserEmail(assignment)}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {getAssignmentDate(assignment) ? 
                    new Date(getAssignmentDate(assignment)).toLocaleDateString() : 
                    'N/A'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                    (assignment.status || 'Active') === 'Active' ? 'bg-green-100 text-green-800' :
                    (assignment.status || 'Active') === 'Completed' ? 'bg-blue-100 text-blue-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {assignment.status || 'Active'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                  <button
                    onClick={() => handleViewDetails(assignment)}
                    className="text-indigo-600 hover:text-indigo-900"
                  >
                    View
                  </button>
                  {(assignment.status || 'Active') === 'Active' && (
                    <button
                      onClick={() => handleUnassignAsset(assignment.assignmentId)}
                      className="text-red-600 hover:text-red-900"
                    >
                      Unassign
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredAssignments.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No assignments found</p>
            <p className="text-gray-400 mt-2">
              {assignments.length === 0 ? 'No assignments have been made yet' : 'No assignments match your search criteria'}
            </p>
            <button 
              onClick={() => setShowAssignModal(true)}
              disabled={availableAssets.length === 0 || users.length === 0}
              className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Create First Assignment
            </button>
          </div>
        )}
      </div>

      {/* Assign Asset Modal */}
      <Modal
        isOpen={showAssignModal}
        onClose={() => setShowAssignModal(false)}
        title="Assign Asset"
        size="lg"
      >
        <form onSubmit={handleAssignAsset} className="space-y-4">
          <Select
            label="Asset"
            name="assetId"
            value={assignmentForm.assetId}
            onChange={handleInputChange}
            required
            options={availableAssets.map(asset => ({
              value: asset.assetId,
              label: `${asset.assetName} (${asset.assetCode}) - ${asset.status}`
            }))}
            placeholder="Select an asset"
          />

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Assign To User *</label>
            <select
              name="userId"
              value={assignmentForm.userId}
              onChange={handleInputChange}
              required
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
            >
              <option value="">Select a user</option>
              {users.map(user => (
                <option key={user.userId || user.id} value={user.userId || user.id}>
                  {user.fullName || user.userName} ({user.email})
                  {user.roleName ? ` - ${user.roleName}` : ''}
                </option>
              ))}
            </select>
            {users.length === 0 && (
              <p className="text-red-500 text-xs mt-1">No staff found in your department</p>
            )}
          </div>

          <Input
            label="Remarks"
            name="remarks"
            value={assignmentForm.remarks}
            onChange={handleInputChange}
            multiline
            rows={3}
            placeholder="Enter any remarks about this assignment"
          />

          <div className="flex justify-end space-x-4 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowAssignModal(false)}
              disabled={assigning}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={assigning || availableAssets.length === 0 || users.length === 0}
            >
              {assigning ? 'Assigning...' : 'Assign Asset'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Assignment Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title="Assignment Details"
        size="lg"
      >
        {selectedAssignment && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold">Asset:</h4>
              <p className="mb-2">{getAssetName(selectedAssignment)}</p>
              <p className="text-sm text-gray-600">{getAssetCode(selectedAssignment)}</p>
            </div>
            <div>
              <h4 className="font-semibold">Assigned To:</h4>
              <p className="mb-2">{getUserName(selectedAssignment)}</p>
              <p className="text-sm text-gray-600">{getUserEmail(selectedAssignment)}</p>
            </div>
            <div>
              <h4 className="font-semibold">Assignment Date:</h4>
              <p className="mb-2">
                {getAssignmentDate(selectedAssignment) ? 
                  new Date(getAssignmentDate(selectedAssignment)).toLocaleDateString() : 
                  'N/A'}
              </p>
            </div>
            <div>
              <h4 className="font-semibold">Status:</h4>
              <p className="mb-2">
                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                  (selectedAssignment.status || 'Active') === 'Active' ? 'bg-green-100 text-green-800' :
                  (selectedAssignment.status || 'Active') === 'Completed' ? 'bg-blue-100 text-blue-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {selectedAssignment.status || 'Active'}
                </span>
              </p>
            </div>
            <div className="col-span-2">
              <h4 className="font-semibold">Remarks:</h4>
              <p className="mb-2">{selectedAssignment.remarks || 'No remarks provided'}</p>
            </div>
            {selectedAssignment.assignedBy && (
              <div>
                <h4 className="font-semibold">Assigned By:</h4>
                <p className="mb-2">{selectedAssignment.assignedBy}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DeptAssetAssignment;
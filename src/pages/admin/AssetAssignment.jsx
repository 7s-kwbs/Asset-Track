// src/pages/admin/AssetAssignment.jsx
import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { assignmentService } from '../../services/assignmentService';
import { assetService } from '../../services/assetService';
import { userService } from '../../services/userService';

const AssetAssignment = () => {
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

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      
      const [assignmentsResponse, assetsResponse, usersResponse] = await Promise.all([
        assignmentService.getAssignments().catch(err => { 
          throw new Error(`Assignments: ${err.userMessage || err.message}`);
        }),
        assetService.getAssets().catch(err => { 
          throw new Error(`Assets: ${err.userMessage || err.message}`);
        }),
        userService.getUsers().catch(err => { 
          throw new Error(`Users: ${err.userMessage || err.message}`);
        })
      ]);

      // 1. PROCESS ASSETS - Handle the wrapped response { success, message, data }
      const assetsData = assetsResponse.data?.data || [];
      setAvailableAssets(assetsData.filter(asset => asset.status === 'Available' || asset.status === 'Approved'));

      // 2. PROCESS USERS - Handle different response structures
      let usersData = [];
      if (Array.isArray(usersResponse.data)) {
        usersData = usersResponse.data; // Direct array
      } else if (usersResponse.data?.data && Array.isArray(usersResponse.data.data)) {
        usersData = usersResponse.data.data; // Wrapped array
      } else if (usersResponse.data && typeof usersResponse.data === 'object') {
        // Try to find array in response object
        for (const key in usersResponse.data) {
          if (Array.isArray(usersResponse.data[key])) {
            usersData = usersResponse.data[key];
            break;
          }
        }
      }
      setUsers(usersData);

      // 3. PROCESS ASSIGNMENTS - assignmentsResponse.data IS THE ARRAY ITSELF
      const assignmentsData = assignmentsResponse.data; 

      // ENHANCEMENT: Enrich assignments with CORRECT data mapping
      const enrichedAssignments = assignmentsData.map(assignment => {
        // Find asset details - use assetId from assignment (GUID to GUID)
        const asset = assetsData.find(a => a.assetId === assignment.assetId);
        
        // Find user details - use assignedToUsername to find user, then get their GUID id
        const user = usersData.find(u => 
          u.email === assignment.assignedToUsername || 
          u.userName === assignment.assignedToUsername ||
          u.userEmail === assignment.assignedToUsername
        );
        
        return {
          ...assignment,
          asset: asset || null,
          user: user || null,
          // Use actual data from API responses
          assetName: asset ? asset.assetName : 'Unknown Asset',
          assetCode: asset ? asset.assetCode : 'N/A',
          userName: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : assignment.assignedToUsername,
          userEmail: assignment.assignedToUsername, // Direct from API response
          userId: user ? (user.userId || user.id) : null, // Store GUID for reference
          assignmentDate: assignment.assignedDate, // Use correct field name from API
          status: 'Active' // Default status
        };
      });
      
      setAssignments(enrichedAssignments);

    } catch (err) {
      const errorMsg = err.message || err.userMessage || 'Failed to load data';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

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
      // Find the selected items using the correct ID fields
      const selectedAsset = availableAssets.find(a => a.assetId === assignmentForm.assetId);
      
      // Find user by both possible ID fields
      const selectedUser = users.find(u => 
        u.userId === assignmentForm.userId || u.id === assignmentForm.userId
      );

      if (!selectedAsset) {
        throw new Error(`Asset not found with ID: ${assignmentForm.assetId}`);
      }
      if (!selectedUser) {
        throw new Error(`User not found with ID: ${assignmentForm.userId}`);
      }

      // Validate GUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      
      if (!uuidRegex.test(assignmentForm.assetId)) {
        throw new Error(`Invalid assetId format: ${assignmentForm.assetId}`);
      }
      
      if (!uuidRegex.test(assignmentForm.userId)) {
        throw new Error(`Invalid userId format: ${assignmentForm.userId}`);
      }

      // Prepare data in the format backend expects
      const requestData = {
        assetId: assignmentForm.assetId, // GUID
        userId: assignmentForm.userId,   // GUID
        remarks: assignmentForm.remarks.trim()
      };

      await assignmentService.assignAsset(requestData);
      
      setSuccess('Asset assigned successfully!');
      setShowAssignModal(false);
      
      // Reset form
      setAssignmentForm({
        assetId: '',
        userId: '',
        remarks: ''
      });

      await fetchData();
      setTimeout(() => setSuccess(''), 3000);

    } catch (err) {
      if (err.response?.data) {
        // Handle different error formats
        if (err.response.data.errors) {
          const validationErrors = Object.entries(err.response.data.errors)
            .map(([field, errors]) => `${field}: ${errors.join(', ')}`)
            .join('\n');
          setError(`Validation errors:\n${validationErrors}`);
        } else if (err.response.data.message) {
          setError(err.response.data.message);
        } else {
          setError('Assignment failed. Please check the data and try again.');
        }
      } else {
        setError(err.message || 'Failed to assign asset');
      }
    } finally {
      setAssigning(false);
    }
  };

  const handleUnassignAsset = async (assignmentId) => {
    if (!window.confirm('Are you sure you want to unassign this asset?')) {
      return;
    }

    try {
      await assignmentService.unassignAsset(assignmentId);
      setSuccess('Asset unassigned successfully!');
      await fetchData();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.userMessage || 'Failed to unassign asset';
      setError(errorMsg);
    }
  };

  const handleViewDetails = (assignment) => {
    setSelectedAssignment(assignment);
    setShowDetailsModal(true);
  };

  // Helper function to get asset name from assignment
  const getAssetName = (assignment) => {
    return assignment.assetName || 'Unknown Asset';
  };

  // Helper function to get asset code from assignment
  const getAssetCode = (assignment) => {
    return assignment.assetCode || 'N/A';
  };

  // Helper function to get user name from assignment
  const getUserName = (assignment) => {
    return assignment.userName || assignment.assignedToUsername || 'Unknown User';
  };

  // Helper function to get user email from assignment
  const getUserEmail = (assignment) => {
    return assignment.userEmail || assignment.assignedToUsername || 'N/A';
  };

  // Helper function to get assignment date
  const getAssignmentDate = (assignment) => {
    return assignment.assignmentDate || assignment.assignedDate || assignment.createdAt;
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
        <h1 className="text-2xl font-bold">Asset Assignment</h1>
        <Button onClick={() => setShowAssignModal(true)}>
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
              <tr key={assignment.assignmentId || assignment.id || index} className="hover:bg-gray-50">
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
                      onClick={() => handleUnassignAsset(assignment.assignmentId || assignment.id)}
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
              className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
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
              value: asset.assetId, // GUID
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
                  {user.firstName} {user.lastName} ({user.email})
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Remarks"
            name="remarks"
            value={assignmentForm.remarks}
            onChange={handleInputChange}
            multiline
            rows={3}
            placeholder="Enter any remarks about this assignment"
            required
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
              disabled={assigning}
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

export default AssetAssignment;
import { useEffect, useState } from 'react';
import { useUserStore, useAuthStore } from '../store/index.js';
import { formatDate, formatCurrency } from '../utils/helpers.js';
import Card from '../components/common/Card.jsx';
import Button from '../components/common/Button.jsx';
import Input from '../components/common/Input.jsx';
import Modal from '../components/common/Modal.jsx';
import Badge from '../components/common/Badge.jsx';
import { Plus, Edit, Trash2, UserPlus, DollarSign, Shield } from 'lucide-react';

const Roommates = () => {
  const { users, isLoading, fetchUsers, createUser, updateUser, deleteUser } = useUserStore();
  const { user: currentUser } = useAuthStore();
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ show: false, user: null });
  const [deleteError, setDeleteError] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'user',
  });
  const [errors, setErrors] = useState({});

  const isAdmin = currentUser?.role === 'admin';

  useEffect(() => {
    fetchUsers({ limit: 100 });
  }, [fetchUsers]);

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors(prev => ({ ...prev, [e.target.name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const newErrors = {};
    if (!formData.name) newErrors.name = 'Name is required';
    if (!formData.email) newErrors.email = 'Email is required';
    if (!editingUser && !formData.password) {
      newErrors.password = 'Password is required for new users';
    } else if (!editingUser && formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    let result;
    if (editingUser) {
      // For updates, remove password if empty and only send changed fields
      const updateData = { ...formData };
      if (!updateData.password) {
        delete updateData.password;
      }
      result = await updateUser(editingUser._id, updateData);
    } else {
      result = await createUser(formData);
    }

    if (result.success) {
      setShowForm(false);
      setEditingUser(null);
      setFormData({ name: '', email: '', phone: '', password: '', role: 'user' });
      fetchUsers({ limit: 100 });
    } else {
      setErrors({ submit: result.error });
    }
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      password: '',
      role: user.role,
    });
    setShowForm(true);
  };

  const handleDelete = async () => {
    // Guard clause: ensure user exists and has valid ID
    if (!deleteModal.user?._id) {
      const errorMsg = 'Cannot delete user: invalid user ID';
      console.error(errorMsg);
      setDeleteError(errorMsg);
      return;
    }

    // Prevent multiple delete requests
    if (isDeleting) return;

    setIsDeleting(true);
    setDeleteError(null);

    const result = await deleteUser(deleteModal.user._id);
    setIsDeleting(false);

    if (result.success) {
      setDeleteModal({ show: false, user: null });
      fetchUsers({ limit: 100 });
    } else {
      setDeleteError(result.error || 'Failed to delete user. Please try again.');
    }
  };

  const handleCloseDeleteModal = () => {
    setDeleteModal({ show: false, user: null });
    setDeleteError(null);
    setIsDeleting(false);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingUser(null);
    setFormData({ name: '', email: '', phone: '', password: '', role: 'user' });
    setErrors({});
  };

  const activeUsers = users.filter(u => !u.isDeleted);
  const totalSpending = users.reduce((sum, u) => sum + (u.totalSpent || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Roommates</h1>
          <p className="text-gray-500">Manage your flatmates and their roles</p>
        </div>
        {isAdmin && (
          <Button onClick={() => setShowForm(true)}>
            <UserPlus className="w-4 h-4 mr-2" />
            Add Roommate
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary-100 rounded-lg">
              <UserPlus className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Roommates</p>
              <p className="text-2xl font-bold text-gray-900">{activeUsers.length}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Group Spending</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalSpending)}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-yellow-100 rounded-lg">
              <DollarSign className="w-6 h-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Avg per Person</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(activeUsers.length > 0 ? totalSpending / activeUsers.length : 0)}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Roommates Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      ) : activeUsers.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <UserPlus className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No roommates yet</h3>
          <p className="text-gray-500 mb-4">
            {isAdmin 
              ? 'Add your first roommate to start tracking expenses' 
              : 'Waiting for the admin to add roommates'}
          </p>
          {isAdmin && (
            <Button onClick={() => setShowForm(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Roommate
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeUsers.map(user => (
            <Card key={user._id} hover className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-primary-600 flex items-center justify-center text-white text-lg font-medium">
                    {user.name?.charAt(0).toUpperCase() || '?'}
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">{user.name}</h3>
                    <p className="text-sm text-gray-500">{user.email}</p>
                  </div>
                </div>
                {isAdmin && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleEdit(user)}
                    className="p-1 text-gray-400 hover:text-gray-600 rounded hover:bg-gray-100"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteModal({ show: true, user })}
                    className="p-1 text-gray-400 hover:text-red-600 rounded hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-gray-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-500">Total Spent</span>
                  <span className="font-medium text-gray-900">
                    {formatCurrency(user.totalSpent || 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-500">Expenses</span>
                  <span className="font-medium text-gray-900">
                    {user.expenseCount || 0}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">Role</span>
                  <Badge variant={user.role === 'admin' ? 'primary' : 'default'}>
                    {user.role}
                  </Badge>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs text-gray-500">
                <span>Joined: {formatDate(user.createdAt)}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit User Modal */}
      <Modal
        isOpen={showForm}
        onClose={handleCloseForm}
        title={editingUser ? 'Edit Roommate' : 'Add New Roommate'}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {errors.submit && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
              {errors.submit}
            </div>
          )}

          <Input
            label="Full Name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="Enter name"
            error={errors.name}
            required
          />

          <Input
            label="Email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="Enter email"
            error={errors.email}
            required
            disabled={editingUser}
          />

          {!editingUser && (
            <Input
              label="Password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Set password for user"
              error={errors.password}
              required
              helperText="Password must be at least 6 characters"
            />
          )}

          <Input
            label="Phone (optional)"
            name="phone"
            type="tel"
            value={formData.phone}
            onChange={handleChange}
            placeholder="Enter phone number"
          />

          {isAdmin && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Role</label>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="secondary" onClick={handleCloseForm}>
              Cancel
            </Button>
            <Button type="submit">
              {editingUser ? 'Update' : 'Add'} Roommate
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModal.show}
        onClose={handleCloseDeleteModal}
        title="Delete Roommate"
        size="sm"
      >
        <div className="space-y-4">
          {deleteError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
              {deleteError}
            </div>
          )}
          <p className="text-gray-600">
            Are you sure you want to delete "{deleteModal.user?.name}"?
            This will also delete all their expense records.
          </p>
          <div className="flex justify-end gap-3">
            <Button
              variant="secondary"
              onClick={handleCloseDeleteModal}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button 
              variant="danger" 
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Roommates;


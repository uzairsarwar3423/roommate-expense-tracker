import { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { useUserStore, useExpenseStore, useAuthStore } from '../../store/index.js';
import Button from '../common/Button.jsx';
import Input from '../common/Input.jsx';
import Card from '../common/Card.jsx';

// ============================================
// OBJECTID VALIDATION HELPER (Phase 2)
// ============================================

/**
 * Validates if a string is a valid MongoDB ObjectId
 * @param {string} id - The ID to validate
 * @returns {boolean} - True if valid ObjectId
 */
const isValidObjectId = (id) => {
  if (!id || typeof id !== 'string') return false;
  // MongoDB ObjectId is a 24-character hex string
  return /^[0-9a-fA-F]{24}$/.test(id);
};

/**
 * Validates an array of ObjectIds
 * @param {Array} ids - Array of IDs to validate
 * @returns {Object} - { valid: boolean, invalidIds: Array }
 */
const validateObjectIdArray = (ids) => {
  if (!Array.isArray(ids)) {
    return { valid: false, invalidIds: [], error: 'Not an array' };
  }

  const invalidIds = ids.filter(id => !isValidObjectId(id));
  return {
    valid: invalidIds.length === 0,
    invalidIds,
    error: invalidIds.length > 0 ? `Invalid IDs: ${invalidIds.join(', ')}` : null
  };
};

const CATEGORIES = [
  { value: 'food', label: '🍔 Food', icon: '🍔' },
  { value: 'groceries', label: '🛒 Groceries', icon: '🛒' },
  { value: 'rent', label: '🏠 Rent', icon: '🏠' },
  { value: 'utilities', label: '💡 Utilities', icon: '💡' },
  { value: 'internet', label: '📶 Internet', icon: '📶' },
  { value: 'cleaning', label: '🧹 Cleaning', icon: '🧹' },
  { value: 'supplies', label: '📦 Supplies', icon: '📦' },
  { value: 'entertainment', label: '🎮 Entertainment', icon: '🎮' },
  { value: 'transportation', label: '🚗 Transportation', icon: '🚗' },
  { value: 'other', label: '📝 Other', icon: '📝' },
];

const SPLIT_METHODS = [
  { value: 'equal', label: 'Equal Split', description: 'Divide equally among all participants' },
  { value: 'custom', label: 'Custom Split', description: 'Specify exact amounts for each person' },
  { value: 'percentage', label: 'Percentage Split', description: 'Split by percentage' },
];

const ExpenseForm = ({ expense, onClose, onSuccess }) => {
  const { users, fetchUsers, isLoading: isUsersLoading } = useUserStore();
  const { createExpense, updateExpense, isLoading: isExpenseLoading } = useExpenseStore();
  const { user: currentUser } = useAuthStore();

  // Combine loading states
  const isLoading = isExpenseLoading || isUsersLoading;

  // Define activeUsers at component scope to avoid ReferenceError
  const activeUsers = users.filter(u => u && u._id && u.isActive !== false);

  // Track if data is ready
  const [isReady, setIsReady] = useState(false);

  const [formData, setFormData] = useState({
    title: expense?.title || '',
    description: expense?.description || '',
    amount: expense?.amount?.toString() || '',
    category: expense?.category || 'food',
    paidBy: expense?.paidBy?._id || expense?.paidBy || '',
    splitMethod: expense?.splitMethod || 'equal',
    date: expense?.date ? new Date(expense.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    notes: expense?.notes || '',
    participants: expense?.splitDetails?.map(d => d.user._id || d.user) || [],
    splitDetails: expense?.splitDetails?.map(d => ({
      user: d.user._id || d.user,
      share: d.share,
      shareType: d.shareType || 'amount'
    })) || [],
  });

  const [errors, setErrors] = useState({});

  // ============================================
  // FETCH USERS ON MOUNT
  // ============================================
  useEffect(() => {
    let mounted = true;

    const loadData = async () => {
      console.log('=== ExpenseForm: Loading users ===');
      try {
        await fetchUsers();
        if (mounted) {
          console.log('=== ExpenseForm: Users loaded, count:', users.length);
          setIsReady(true);
        }
      } catch (error) {
        console.error('Error loading users:', error);
        if (mounted) setIsReady(true);
      }
    };

    loadData();

    return () => { mounted = false; };
  }, [fetchUsers]);

  // ============================================
  // AUTO-INITIALIZE FORM WHEN USERS ARE READY
  // ============================================
  useEffect(() => {
    if (!isReady) return;

    // Get active users
    console.log('=== ExpenseForm: Active users:', activeUsers.length);

    // If no participants selected yet, auto-select all active users
    if (formData.participants.length === 0 && activeUsers.length > 0) {
      console.log('=== ExpenseForm: Auto-selecting participants ===');
      const participantIds = activeUsers.map(u => u._id);

      // Calculate equal split
      const amount = parseFloat(formData.amount) || 0;
      const splitDetails = participantIds.map(userId => ({
        user: userId,
        share: amount > 0 ? Math.round((amount / participantIds.length) * 100) / 100 : 0,
        shareType: 'amount'
      }));

      setFormData(prev => ({
        ...prev,
        participants: participantIds,
        splitDetails,
        // Auto-select first user as payer if not set
        paidBy: prev.paidBy || activeUsers[0]?._id || ''
      }));
    }
  }, [isReady, users, formData.participants.length]);

  // ============================================
  // VALIDATION STATUS
  // ============================================

  const validationStatus = useMemo(() => {

    const status = {
      isValid: false,
      paidByValid: false,
      participantsValid: false,
      issues: []
    };

    // Check if users are loading
    if (!isReady || isUsersLoading) {
      status.issues.push('Loading users...');
      return status;
    }

    // Check if users are available
    if (activeUsers.length === 0) {
      status.issues.push('No users available. Please add users first.');
      return status;
    }

    // Check paidBy
    status.paidByValid = isValidObjectId(formData.paidBy);
    if (!status.paidByValid) {
      status.issues.push('Please select a payer');
    }

    // Check participants - ensure they're valid ObjectIds
    if (!Array.isArray(formData.participants) || formData.participants.length === 0) {
      status.participantsValid = false;
      status.issues.push('Select at least one participant');
    } else {
      // Filter out empty/invalid IDs and check
      const validParticipants = formData.participants.filter(id => isValidObjectId(id));
      if (validParticipants.length === 0) {
        status.participantsValid = false;
        status.issues.push('No valid participants selected');
      } else if (validParticipants.length !== formData.participants.length) {
        // Has some invalid IDs
        status.participantsValid = false;
        const invalidIds = formData.participants.filter(id => !isValidObjectId(id) && id);
        status.issues.push(`Invalid participant IDs: ${invalidIds.join(', ')}`);
      } else {
        status.participantsValid = true;
      }
    }

    // Overall validity
    status.isValid = status.paidByValid && status.participantsValid &&
      formData.title && parseFloat(formData.amount) > 0;

    return status;
  }, [formData.paidBy, formData.participants, formData.title, formData.amount, users, isReady, isUsersLoading]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    // Auto-update shares if amount changes and split method is equal
    if (name === 'amount' && formData.splitMethod === 'equal') {
      const amount = parseFloat(value) || 0;
      const participants = formData.participants;

      const newSplitDetails = participants.map(userId => ({
        user: userId,
        share: amount > 0 && participants.length > 0 ? Math.round((amount / participants.length) * 100) / 100 : 0,
        shareType: 'amount'
      }));

      setFormData(prev => ({
        ...prev,
        [name]: value,
        splitDetails: newSplitDetails
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }

    setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const handleParticipantChange = (userId) => {
    setFormData(prev => {
      const participants = prev.participants.includes(userId)
        ? prev.participants.filter(id => id !== userId)
        : [...prev.participants, userId];

      // Recalculate split details
      const splitDetails = prev.splitMethod === 'equal'
        ? participants.map(userId => ({ user: userId, share: 0, shareType: 'amount' }))
        : prev.splitDetails.filter(d => participants.includes(d.user))
          .map(d => ({ ...d, user: d.user }));

      // If equal split, recalculate shares
      if (prev.splitMethod === 'equal' && prev.amount) {
        const amount = parseFloat(prev.amount);
        if (!isNaN(amount) && participants.length > 0) {
          const perPerson = Math.round((amount / participants.length) * 100) / 100;
          splitDetails.forEach(d => d.share = perPerson);
        }
      }

      return { ...prev, participants, splitDetails };
    });
  };

  const handleSplitDetailChange = (userId, field, value) => {
    setFormData(prev => {
      const splitDetails = prev.splitDetails.map(d => {
        if (d.user === userId) {
          return { ...d, [field]: field === 'share' ? parseFloat(value) || 0 : value };
        }
        return d;
      });

      // Validate custom split total
      if (prev.splitMethod === 'custom') {
        const total = splitDetails.reduce((sum, d) => sum + d.share, 0);
        const amount = parseFloat(prev.amount) || 0;
        if (Math.abs(total - amount) > 0.02) {
          setErrors(prev => ({
            ...prev,
            splitTotal: `Total split (${total.toFixed(2)}) doesn't match amount (${amount.toFixed(2)})`
          }));
        } else {
          setErrors(prev => ({ ...prev, splitTotal: '' }));
        }
      }

      return { ...prev, splitDetails };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // ============================================
    // FRONTEND OBJECTID VALIDATION (Phase 2)
    // ============================================

    // Validate paidBy is a valid ObjectId
    if (!formData.paidBy) {
      setErrors(prev => ({ ...prev, paidBy: 'Please select who paid' }));
      return;
    }

    if (!isValidObjectId(formData.paidBy)) {
      console.error('Invalid paidBy ID:', formData.paidBy);
      setErrors(prev => ({
        ...prev,
        paidBy: `Invalid payer ID format: '${formData.paidBy}'. Expected 24-character MongoDB ObjectId.`
      }));
      return;
    }

    // Validate participants array
    if (!Array.isArray(formData.participants) || formData.participants.length === 0) {
      setErrors(prev => ({ ...prev, participants: 'Select at least one participant' }));
      return;
    }

    // Validate each participant ID
    const participantValidation = validateObjectIdArray(formData.participants);
    if (!participantValidation.valid) {
      console.error('Invalid participant IDs:', participantValidation.invalidIds);
      setErrors(prev => ({
        ...prev,
        participants: `Invalid participant IDs: ${participantValidation.invalidIds.join(', ')}. All must be valid 24-character ObjectIds.`
      }));
      return;
    }

    // Validate splitDetails if provided
    if (formData.splitDetails && Array.isArray(formData.splitDetails)) {
      const invalidSplitUserIds = formData.splitDetails
        .filter(d => !d.user || !isValidObjectId(d.user))
        .map(d => d.user);

      if (invalidSplitUserIds.length > 0) {
        console.error('Invalid user IDs in splitDetails:', invalidSplitUserIds);
        setErrors(prev => ({
          ...prev,
          splitDetails: `Invalid user IDs in split details: ${invalidSplitUserIds.join(', ')}`
        }));
        return;
      }
    }

    // Validate users are loaded
    if (activeUsers.length === 0) {
      setErrors(prev => ({
        ...prev,
        backend: 'No users available. Please wait for users to load or add users first.'
      }));
      return;
    }

    // Basic field validation
    const newErrors = {};
    if (!formData.title) newErrors.title = 'Title is required';
    if (!formData.amount || parseFloat(formData.amount) <= 0) newErrors.amount = 'Valid amount is required';
    if (formData.splitMethod === 'custom') {
      const total = formData.splitDetails.reduce((sum, d) => sum + d.share, 0);
      const amount = parseFloat(formData.amount) || 0;
      if (Math.abs(total - amount) > 0.02) {
        newErrors.splitTotal = `Total split (${total.toFixed(2)}) doesn't match amount (${amount.toFixed(2)})`;
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(prev => ({ ...prev, ...newErrors }));
      return;
    }

    const data = {
      title: formData.title,
      description: formData.description,
      amount: parseFloat(formData.amount),
      currency: 'PKR', // Default currency
      category: formData.category,
      paidBy: formData.paidBy,
      splitMethod: formData.splitMethod,
      date: formData.date,
      notes: formData.notes,
      participants: formData.participants,
      splitDetails: formData.splitDetails,
      createdBy: currentUser?._id, // Add createdBy from authStore
    };

    // DEBUG: Log the payload before sending
    console.log('=== FRONTEND EXPENSE PAYLOAD ===');
    console.log('Payload:', JSON.stringify(data, null, 2));
    console.log('Validation check:');
    console.log('- title:', data.title, data.title ? '✓' : '✗');
    console.log('- amount:', data.amount, typeof data.amount, data.amount > 0 ? '✓' : '✗');
    console.log('- paidBy:', data.paidBy, isValidObjectId(data.paidBy) ? '✓ (valid ObjectId)' : '✗ (invalid)');
    console.log('- splitMethod:', data.splitMethod, data.splitMethod ? '✓' : '✗');
    console.log('- participants:', data.participants.length, participantValidation.valid ? '✓ (all valid)' : '✗ (has invalid)');
    console.log('- splitDetails users:', formData.splitDetails.map(d => d.user).every(id => isValidObjectId(id)) ? '✓ (all valid)' : '✗ (has invalid)');

    let result;
    if (expense) {
      result = await updateExpense(expense._id, data);
    } else {
      result = await createExpense(data);
    }

    if (result.success) {
      onSuccess?.();
      onClose?.();
    } else {
      // Show backend error to user
      console.error('Backend error:', result.error, result.details);
      setErrors(prev => ({
        ...prev,
        backend: result.error || 'Failed to create expense'
      }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Basic Info */}
      <Card className="p-4">
        <h3 className="font-medium text-gray-900 mb-4">Basic Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <Input
              label="Title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g., Dinner at Restaurant"
              error={errors.title}
            />
          </div>

          <Input
            label="Amount (PKR)"
            name="amount"
            type="number"
            value={formData.amount}
            onChange={handleChange}
            placeholder="0.00"
            error={errors.amount}
          />

          <div>
            <label className="label">Category</label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="input"
            >
              {CATEGORIES.map(cat => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Date</label>
            <input
              type="date"
              name="date"
              value={formData.date}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="label">Paid By</label>
            <select
              name="paidBy"
              value={formData.paidBy}
              onChange={handleChange}
              className="input"
              error={errors.paidBy}
            >
              <option value="">Select who paid</option>
              {users.filter(u => u && u._id && u.isActive !== false).map(user => (
                <option key={user._id} value={user._id}>
                  {user.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4">
          <Input
            label="Description (optional)"
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="Optional description"
          />
        </div>
      </Card>

      {/* Split Method */}
      <Card className="p-4">
        <h3 className="font-medium text-gray-900 mb-4">Split Method</h3>
        <div className="grid grid-cols-3 gap-3 mb-4">
          {SPLIT_METHODS.map(method => (
            <button
              key={method.value}
              type="button"
              onClick={() => setFormData(prev => ({ ...prev, splitMethod: method.value }))}
              className={`p-3 rounded-lg border-2 text-left transition-all ${formData.splitMethod === method.value
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-200 hover:border-gray-300'
                }`}
            >
              <p className="font-medium text-gray-900">{method.label}</p>
              <p className="text-xs text-gray-500">{method.description}</p>
            </button>
          ))}
        </div>
      </Card>

      {/* Participants */}
      <Card className="p-4">
        <h3 className="font-medium text-gray-900 mb-4">Participants</h3>
        {errors.participants && (
          <p className="text-sm text-red-500 mb-2">{errors.participants}</p>
        )}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {users.filter(u => u && u._id && u.isActive !== false).map(user => (
            <label
              key={user._id}
              className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-all ${formData.participants.includes(user._id)
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-200 hover:border-gray-300'
                }`}
            >
              <input
                type="checkbox"
                checked={formData.participants.includes(user._id)}
                onChange={() => handleParticipantChange(user._id)}
                className="rounded text-primary-600"
              />
              <span className="text-sm text-gray-900">{user.name}</span>
            </label>
          ))}
        </div>

        {/* Custom/Percentage Split Details */}
        {formData.splitMethod !== 'equal' && formData.participants.length > 0 && (
          <div className="mt-4">
            <h4 className="text-sm font-medium text-gray-700 mb-2">
              {formData.splitMethod === 'custom' ? 'Enter amounts:' : 'Enter percentages:'}
            </h4>
            {errors.splitTotal && (
              <p className="text-sm text-red-500 mb-2">{errors.splitTotal}</p>
            )}
            <div className="space-y-2">
              {formData.participants.map(userId => {
                const user = activeUsers.find(u => u._id === userId);
                const detail = formData.splitDetails.find(d => d.user === userId);
                return (
                  <div key={userId} className="flex items-center gap-3">
                    <span className="w-32 text-sm text-gray-600 truncate">{user?.name}</span>
                    <input
                      type="number"
                      value={detail?.share || ''}
                      onChange={(e) => handleSplitDetailChange(userId, 'share', e.target.value)}
                      placeholder={formData.splitMethod === 'percentage' ? '0' : '0.00'}
                      className="input flex-1"
                    />
                    <span className="text-sm text-gray-500 w-8">
                      {formData.splitMethod === 'percentage' ? '%' : 'PKR'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Card>

      {/* Split Summary (Real-time Calculation) */}
      <Card className="p-4 bg-blue-50 border border-blue-200">
        <h3 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
          <span className="p-1 bg-blue-100 rounded">📊</span> Expense Breakdown
        </h3>

        {formData.paidBy && activeUsers.find(u => u._id === formData.paidBy) ? (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center text-blue-800 font-medium pb-2 border-b border-blue-100">
              <span>Total Amount</span>
              <span>PKR {parseFloat(formData.amount || 0).toFixed(2)}</span>
            </div>

            <div className="space-y-2">
              <p className="text-blue-900">
                <span className="font-bold">{activeUsers.find(u => u._id === formData.paidBy)?.name}</span> paid the full amount.
              </p>

              {formData.participants.length > 0 ? (
                <ul className="space-y-1 pl-4 list-disc text-blue-800">
                  {formData.participants
                    .filter(id => id !== formData.paidBy)
                    .map(userId => {
                      const user = activeUsers.find(u => u._id === userId);
                      const detail = formData.splitDetails.find(d => d.user === userId);
                      const share = detail?.share || 0;

                      return (
                        <li key={userId}>
                          <span className="font-medium">{user?.name}</span> owes <span className="font-medium">PKR {share.toFixed(2)}</span>
                        </li>
                      );
                    })}
                </ul>
              ) : (
                <p className="text-blue-600 italic">No other participants selected.</p>
              )}

              {formData.participants.length > 0 && (
                <div className="mt-3 pt-2 border-t border-blue-100 text-blue-900">
                  <p>
                    <span className="font-bold">{activeUsers.find(u => u._id === formData.paidBy)?.name}</span> is owed a total of {' '}
                    <span className="font-bold text-green-700">
                      PKR {formData.splitDetails
                        .filter(d => d.user !== formData.paidBy)
                        .reduce((sum, d) => sum + (d.share || 0), 0)
                        .toFixed(2)}
                    </span>
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="text-blue-600 italic text-sm">Select a payer and enter amount to see breakdown.</p>
        )}
      </Card>

      {/* Notes */}
      <Card className="p-4">
        <h3 className="font-medium text-gray-900 mb-4">Notes (optional)</h3>
        <textarea
          name="notes"
          value={formData.notes}
          onChange={handleChange}
          placeholder="Add any additional notes..."
          rows={3}
          className="input"
        />
      </Card>

      {/* Backend Error Display */}
      {errors.backend && (
        <Card className="p-4 bg-red-50 border border-red-200">
          <h3 className="font-medium text-red-800 mb-2">Error from server:</h3>
          <p className="text-sm text-red-600">{errors.backend}</p>
          <p className="text-xs text-red-500 mt-2">
            Check browser console (F12) for detailed payload and validation info.
          </p>
        </Card>
      )}

      {/* Actions */}
      <div className="flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="submit"
          isLoading={isLoading}
          disabled={!validationStatus.isValid}
        >
          {expense ? 'Update Expense' : 'Add Expense'}
        </Button>
      </div>

      {/* Validation Status Indicator */}
      <Card className={`p-3 ${validationStatus.isValid
        ? 'bg-green-50 border border-green-200'
        : 'bg-yellow-50 border border-yellow-200'
        }`}>
        <div className="flex items-center gap-2">
          {validationStatus.isValid ? (
            <CheckCircle className="w-5 h-5 text-green-600" />
          ) : (
            <AlertCircle className="w-5 h-5 text-yellow-600" />
          )}
          <span className={`text-sm font-medium ${validationStatus.isValid ? 'text-green-800' : 'text-yellow-800'
            }`}>
            {validationStatus.isValid
              ? 'All validations passed - Ready to submit'
              : 'Please fix the following issues:'}
          </span>
        </div>
        {!validationStatus.isValid && validationStatus.issues.length > 0 && (
          <ul className="mt-2 ml-7 list-disc list-inside text-sm text-yellow-700">
            {validationStatus.issues.map((issue, index) => (
              <li key={index}>{issue}</li>
            ))}
          </ul>
        )}
      </Card>
    </form>
  );
};

export default ExpenseForm;


import { useEffect, useState } from 'react';
import { Link, useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { useExpenseStore, useUserStore } from '../store/index.js';
import { formatCurrency, formatDate, getCategoryIcon, getCategoryColor } from '../utils/helpers.js';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import ExpenseCard from '../components/expenses/ExpenseCard';
import ExpenseForm from '../components/expenses/ExpenseForm';
import { Plus, Search, Filter, Download, Calendar } from 'lucide-react';

const CATEGORIES = [
  { value: '', label: 'All Categories' },
  { value: 'food', label: '🍔 Food' },
  { value: 'groceries', label: '🛒 Groceries' },
  { value: 'rent', label: '🏠 Rent' },
  { value: 'utilities', label: '💡 Utilities' },
  { value: 'internet', label: '📶 Internet' },
  { value: 'cleaning', label: '🧹 Cleaning' },
  { value: 'supplies', label: '📦 Supplies' },
  { value: 'entertainment', label: '🎮 Entertainment' },
  { value: 'transportation', label: '🚗 Transportation' },
  { value: 'other', label: '📝 Other' },
];

const TIME_FILTERS = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: '3months', label: 'Last 3 Months' },
];

const ExpenseList = () => {
  const { expenses, isLoading, fetchExpenses, deleteExpense } = useExpenseStore();
  const { users, fetchUsers } = useUserStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [timeFilter, setTimeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');

  const [showForm, setShowForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ show: false, expense: null });

  // Check if we're on the /expenses/new route and open the form
  useEffect(() => {
    if (location.pathname === '/expenses/new') {
      setShowForm(true);
      setEditingExpense(null);
    }
  }, [location.pathname]);

  useEffect(() => {
    fetchUsers({ limit: 100 });
    loadExpenses();
  }, [fetchUsers, category, timeFilter]);

  const loadExpenses = () => {
    const filters = {
      search,
      category: category || undefined,
      sortBy,
      sortOrder,
    };

    // Add time filter
    const now = new Date();
    let startDate;
    switch (timeFilter) {
      case 'today':
        startDate = new Date(now.setHours(0, 0, 0, 0));
        break;
      case 'week':
        startDate = new Date(now.setDate(now.getDate() - 7));
        break;
      case 'month':
        startDate = new Date(now.setMonth(now.getMonth() - 1));
        break;
      case '3months':
        startDate = new Date(now.setMonth(now.getMonth() - 3));
        break;
      default:
        startDate = undefined;
    }

    if (startDate) {
      filters.startDate = startDate.toISOString();
    }

    fetchExpenses(filters);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    loadExpenses();
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const handleEdit = (expense) => {
    setEditingExpense(expense);
    setShowForm(true);
  };

  const handleDelete = async () => {
    if (deleteModal.expense) {
      const result = await deleteExpense(deleteModal.expense._id);
      if (result.success) {
        setDeleteModal({ show: false, expense: null });
        loadExpenses();
      }
    }
  };

  const handleFormSuccess = () => {
    setShowForm(false);
    setEditingExpense(null);
    loadExpenses();
    // Redirect to /expenses after successful form submission
    navigate('/expenses', { replace: true });
  };

  const exportToCSV = () => {
    const headers = ['Title', 'Amount', 'Category', 'Paid By', 'Date', 'Status'];
    const rows = expenses.map(e => [
      e.title,
      e.amount,
      e.category,
      e.paidBy?.name,
      new Date(e.date).toLocaleDateString(),
      e.status
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expenses-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const filteredExpenses = expenses
    .filter(e => !search || e.title.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      let aVal = a[sortBy];
      let bVal = b[sortBy];
      if (sortBy === 'date') {
        aVal = new Date(aVal);
        bVal = new Date(bVal);
      }
      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      }
      return aVal < bVal ? 1 : -1;
    });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Expenses</h1>
          <p className="text-gray-500">Manage and track all group expenses</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportToCSV}>
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          <Link to="/expenses/new">
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Add Expense
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <form onSubmit={handleSearch} className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search expenses..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </form>

          {/* Category Filter */}
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setSearchParams({ category: e.target.value });
            }}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            {CATEGORIES.map(cat => (
              <option key={cat.value} value={cat.value}>{cat.label}</option>
            ))}
          </select>

          {/* Time Filter */}
          <select
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            {TIME_FILTERS.map(filter => (
              <option key={filter.value} value={filter.value}>{filter.label}</option>
            ))}
          </select>
        </div>
      </Card>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <p className="text-sm text-gray-500">Total Expenses</p>
          <p className="text-2xl font-bold text-gray-900">
            {formatCurrency(expenses.reduce((sum, e) => sum + e.amount, 0))}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-gray-500">This Month</p>
          <p className="text-2xl font-bold text-gray-900">
            {formatCurrency(
              expenses
                .filter(e => new Date(e.date).getMonth() === new Date().getMonth())
                .reduce((sum, e) => sum + e.amount, 0)
            )}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-gray-500">Pending Settlements</p>
          <p className="text-2xl font-bold text-yellow-600">
            {expenses.filter(e => e.status !== 'settled').length}
          </p>
        </Card>
      </div>

      {/* Expenses List */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      ) : filteredExpenses.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Filter className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No expenses found</h3>
          <p className="text-gray-500 mb-4">
            {search || category ? 'Try adjusting your filters' : 'Start by adding your first expense'}
          </p>
          <Link to="/expenses/new">
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Add Expense
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredExpenses.map(expense => (
            <ExpenseCard
              key={expense._id}
              expense={expense}
              onEdit={handleEdit}
              onDelete={(e) => setDeleteModal({ show: true, expense: e })}
            />
          ))}
        </div>
      )}

      {/* Add/Edit Expense Modal */}
      <Modal
        isOpen={showForm}
        onClose={() => {
          setShowForm(false);
          setEditingExpense(null);
          // Redirect to /expenses when closing the form
          navigate('/expenses', { replace: true });
        }}
        title={editingExpense ? 'Edit Expense' : 'Add New Expense'}
        size="lg"
      >
        <ExpenseForm
          expense={editingExpense}
          onClose={() => {
            setShowForm(false);
            setEditingExpense(null);
            // Redirect to /expenses when closing the form
            navigate('/expenses', { replace: true });
          }}
          onSuccess={handleFormSuccess}
        />
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModal.show}
        onClose={() => setDeleteModal({ show: false, expense: null })}
        title="Delete Expense"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-gray-600">
            Are you sure you want to delete "{deleteModal.expense?.title}"?
            This action cannot be undone.
          </p>
          <div className="flex justify-end gap-3">
            <Button
              variant="secondary"
              onClick={() => setDeleteModal({ show: false, expense: null })}
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete}>
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ExpenseList;


import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useDashboardStore, useUserStore, useExpenseStore } from '../store/index.js';
import { formatCurrency, getCategoryIcon } from '../utils/helpers.js';
import Card from '../components/common/Card.jsx';
import Button from '../components/common/Button.jsx';
import { Plus, TrendingUp, DollarSign, Users, Receipt, ArrowRight } from 'lucide-react';

const COLORS = ['#0ea5e9', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

const Dashboard = () => {
  const { dashboardData, fetchDashboard, fetchSettlementSuggestions, isLoading } = useDashboardStore();
  const [suggestions, setSuggestions] = useState([]);
  const { users, fetchUsers } = useUserStore();
  const { expenses, fetchExpenses } = useExpenseStore();

  useEffect(() => {
    fetchDashboard();
    fetchUsers({ limit: 100 });
    fetchExpenses({ limit: 5 });

    // Fetch suggestions
    const loadSuggestions = async () => {
      const result = await fetchSettlementSuggestions();
      if (result.success) {
        setSuggestions(result.data.suggestions || []);
      }
    };
    loadSuggestions();
  }, [fetchDashboard, fetchUsers, fetchExpenses, fetchSettlementSuggestions]);

  if (isLoading && !dashboardData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const stats = dashboardData?.currentPeriod || {};
  const allTime = dashboardData?.allTime || {};
  const expensesByCategory = dashboardData?.expensesByCategory || [];
  const topSpenders = dashboardData?.topSpenders || [];
  const recentExpenses = dashboardData?.recentExpenses || [];
  const dailyTrend = dashboardData?.dailyTrend || [];
  const userBalances = dashboardData?.userBalances || [];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500">Track your group expenses at a glance</p>
        </div>
        <Link to="/expenses/new">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Add Expense
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary-100 rounded-lg">
              <DollarSign className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Expenses</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(stats.totalExpenses || 0)}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <Receipt className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">This Month</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats.expenseCount || 0} expenses
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-yellow-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Settlements</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(stats.totalSettlements || 0)}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-purple-100 rounded-lg">
              <Users className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Roommates</p>
              <p className="text-2xl font-bold text-gray-900">
                {dashboardData?.activeUsers || 0}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Net Balances (Who owes what) */}
      <Card className="p-4">
        <h3 className="font-semibold text-gray-900 mb-4">Current Balances</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {userBalances.length > 0 ? (
            userBalances.map(user => (
              <div
                key={user.userId}
                className={`p-4 rounded-lg border-2 ${user.netBalance > 1
                  ? 'bg-green-50 border-green-200'
                  : user.netBalance < -1
                    ? 'bg-red-50 border-red-200'
                    : 'bg-gray-50 border-gray-200'
                  }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-lg font-bold shadow-sm">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900">{user.name}</p>
                      <p className="text-xs text-gray-500">
                        {user.netBalance > 1 ? 'gets back' : user.netBalance < -1 ? 'owes' : 'settled up'}
                      </p>
                    </div>
                  </div>
                  <span className={`font-bold text-lg ${user.netBalance > 1
                    ? 'text-green-600'
                    : user.netBalance < -1
                      ? 'text-red-600'
                      : 'text-gray-500'
                    }`}>
                    {Math.abs(user.netBalance).toLocaleString('en-PK', { style: 'currency', currency: 'PKR' })}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <p className="text-gray-500 col-span-3 text-center py-4">No balance data available yet.</p>
          )}
        </div>
      </Card>

      {/* Suggested Settlements (Who pays whom) */}
      {suggestions.length > 0 && (
        <Card className="p-4 bg-green-50 border border-green-200">
          <h3 className="font-semibold text-green-900 mb-4 flex items-center gap-2">
            Suggested Settlements (Simplified)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {suggestions.map((suggestion, index) => (
              <div key={index} className="flex items-center gap-3 p-3 bg-white rounded-lg shadow-sm border border-green-100">
                <div className="flex-1 flex items-center gap-2">
                  <span className="font-bold text-gray-800">{suggestion.fromName}</span>
                  <span className="text-gray-500 text-sm">pays</span>
                  <span className="font-bold text-gray-800">{suggestion.toName}</span>
                </div>
                <span className="font-bold text-green-600 bg-green-50 px-3 py-1 rounded-full">
                  {formatCurrency(suggestion.amount)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Spending Trend */}
        <Card className="p-4">
          <h3 className="font-semibold text-gray-900 mb-4">Spending Trend (Last 30 Days)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="_id"
                  tick={{ fontSize: 12 }}
                  tickFormatter={(value) => {
                    const date = new Date(value);
                    return `${date.getDate()}/${date.getMonth() + 1}`;
                  }}
                />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value) => formatCurrency(value)}
                  labelFormatter={(label) => `Date: ${label}`}
                />
                <Bar dataKey="total" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Expenses by Category */}
        <Card className="p-4">
          <h3 className="font-semibold text-gray-900 mb-4">By Category</h3>
          <div className="h-64 flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={expensesByCategory}
                  dataKey="total"
                  nameKey="_id"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, percent }) =>
                    `${name} ${(percent * 100).toFixed(0)}%`
                  }
                >
                  {expensesByCategory.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(value)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Spenders */}
        <Card className="p-4">
          <h3 className="font-semibold text-gray-900 mb-4">Top Spenders</h3>
          {topSpenders.length === 0 ? (
            <p className="text-gray-500 text-sm">No data available</p>
          ) : (
            <div className="space-y-3">
              {topSpenders.slice(0, 5).map((spender, index) => (
                <div key={spender.userId} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-sm font-medium text-primary-600">
                    {index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{spender.name}</p>
                    <p className="text-xs text-gray-500">{spender.count} expenses</p>
                  </div>
                  <span className="font-medium text-gray-900">
                    {formatCurrency(spender.total)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Recent Expenses */}
        <Card className="p-4 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Recent Expenses</h3>
            <Link to="/expenses" className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          {recentExpenses.length === 0 ? (
            <div className="text-center py-8">
              <Receipt className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No expenses yet</p>
              <Link to="/expenses/new" className="text-primary-600 text-sm hover:underline">
                Add your first expense
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {recentExpenses.map((expense) => (
                <div
                  key={expense._id}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center text-lg">
                    {getCategoryIcon(expense.category)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{expense.title}</p>
                    <p className="text-xs text-gray-500">
                      {expense.paidBy?.name} • {new Date(expense.date).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="font-medium text-gray-900">
                    {formatCurrency(expense.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link to="/expenses/new">
          <Card className="p-4 hover:shadow-md transition-shadow cursor-pointer">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary-100 rounded-lg">
                <Plus className="w-5 h-5 text-primary-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900">Add Expense</p>
                <p className="text-sm text-gray-500">Record a new expense</p>
              </div>
            </div>
          </Card>
        </Link>

        <Link to="/settlements">
          <Card className="p-4 hover:shadow-md transition-shadow cursor-pointer">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <DollarSign className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900">Record Settlement</p>
                <p className="text-sm text-gray-500">Settle up with roommate</p>
              </div>
            </div>
          </Card>
        </Link>

        <Link to="/reports">
          <Card className="p-4 hover:shadow-md transition-shadow cursor-pointer">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <TrendingUp className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900">View Reports</p>
                <p className="text-sm text-gray-500">Detailed analytics</p>
              </div>
            </div>
          </Card>
        </Link>
      </div>
    </div>
  );
};

export default Dashboard;


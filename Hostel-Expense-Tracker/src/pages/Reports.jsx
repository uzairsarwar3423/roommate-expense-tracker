import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from 'recharts';
import { useDashboardStore, useExpenseStore, useUserStore } from '../store/index.js';
import { formatCurrency, getCategoryIcon } from '../utils/helpers.js';
import Card from '../components/common/Card.jsx';
import Button from '../components/common/Button.jsx';
import { Download, TrendingUp, Calendar, DollarSign } from 'lucide-react';

const COLORS = ['#0ea5e9', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

const Reports = () => {
  const { fetchReports, isLoading } = useDashboardStore();
  const [reportData, setReportData] = useState(null);

  const [dateRange, setDateRange] = useState('month');

  useEffect(() => {
    const loadReport = async () => {
      const result = await fetchReports({ type: dateRange });
      if (result.success) {
        setReportData(result.data);
      }
    };
    loadReport();
  }, [fetchReports, dateRange]);

  const summary = reportData?.summary || {};
  const totalSpending = summary.totalExpenses || 0;
  const avgExpense = summary.expenseCount ? totalSpending / summary.expenseCount : 0;

  const categoryData = reportData ? Object.entries(reportData.categoryBreakdown || {}).map(([name, data]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    total: data.total,
    count: data.count,
    icon: getCategoryIcon(name)
  })).sort((a, b) => b.total - a.total) : [];

  const trendData = reportData ? Object.entries(reportData.dailyBreakdown || {}).map(([date, data]) => ({
    date,
    total: data.total
  })).sort((a, b) => new Date(a.date) - new Date(b.date)) : [];

  const userBalances = reportData?.userBalances || [];

  const exportToCSV = () => {
    // Exports currently loaded expenses (limited by backend)
    const expenses = reportData?.recentExpenses || [];
    const headers = ['Date', 'Title', 'Category', 'Amount', 'Paid By'];
    const rows = expenses.map(e => [
      new Date(e.date).toLocaleDateString(),
      e.title,
      e.category,
      e.amount,
      e.paidBy?.name || 'Unknown'
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expense-report-${dateRange}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  if (isLoading && !reportData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
          <p className="text-gray-500">Detailed insights into your group expenses</p>
        </div>
        <div className="flex gap-2">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="today">Today</option>
            <option value="weekly">This Week</option>
            <option value="monthly">This Month</option>
            <option value="3months">Last 3 Months</option>
            <option value="6months">Last 6 Months</option>
            <option value="year">This Year</option>
            <option value="all">All Time</option>
          </select>
          <Button variant="outline" onClick={exportToCSV}>
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary-100 rounded-lg">
              <DollarSign className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Spending</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalSpending)}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Expenses</p>
              <p className="text-2xl font-bold text-gray-900">{reportData?.summary?.expenseCount || 0}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-yellow-100 rounded-lg">
              <Calendar className="w-6 h-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Average Expense</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(avgExpense)}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-purple-100 rounded-lg">
              <DollarSign className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Daily Average</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(totalSpending / (dateRange === 'today' ? 1 : dateRange === 'weekly' ? 7 : 30))}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Spending Trend */}
        <Card className="p-4">
          <h3 className="font-semibold text-gray-900 mb-4">Spending Trend</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="date"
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
                <Line type="monotone" dataKey="total" stroke="#0ea5e9" strokeWidth={2} dot={{ fill: '#0ea5e9' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* By Category */}
        <Card className="p-4">
          <h3 className="font-semibold text-gray-900 mb-4">Spending by Category</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="total"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(value)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Charts Row 2 */}
      {/* Roommate Balances */}
      <Card className="p-4">
        <h3 className="font-semibold text-gray-900 mb-4">Roommate Activity & Balances ({dateRange === 'weekly' ? 'This Week' : dateRange === 'monthly' ? 'This Month' : dateRange})</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Name</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Paid</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Owed</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Net Balance</th>
              </tr>
            </thead>
            <tbody>
              {userBalances.map((user) => (
                <tr key={user.userId} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <span className="font-medium text-gray-900">{user.name}</span>
                  </td>
                  <td className="text-right py-3 px-4 font-medium text-gray-900">
                    {formatCurrency(user.totalPaid)}
                  </td>
                  <td className="text-right py-3 px-4 text-gray-600">
                    {formatCurrency(user.totalOwed)}
                  </td>
                  <td className={`text-right py-3 px-4 font-bold ${user.netBalance > 0 ? 'text-green-600' : user.netBalance < 0 ? 'text-red-600' : 'text-gray-500'
                    }`}>
                    {formatCurrency(user.netBalance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>


      {/* Category Breakdown */}
      <Card className="p-4">
        <h3 className="font-semibold text-gray-900 mb-4">Category Breakdown</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Category</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Amount</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">% of Total</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Count</th>
              </tr>
            </thead>
            <tbody>
              {categoryData.map((cat, index) => (
                <tr key={cat.name} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{getCategoryIcon(cat.name)}</span>
                      <span className="font-medium text-gray-900">{cat.name}</span>
                    </div>
                  </td>
                  <td className="text-right py-3 px-4 font-medium text-gray-900">
                    {formatCurrency(cat.total)}
                  </td>
                  <td className="text-right py-3 px-4">
                    <div className="flex items-center justify-end gap-2">
                      <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${(cat.total / totalSpending) * 100}%`,
                            backgroundColor: COLORS[index % COLORS.length]
                          }}
                        />
                      </div>
                      <span className="text-sm text-gray-500 w-12">
                        {((cat.total / totalSpending) * 100).toFixed(1)}%
                      </span>
                    </div>
                  </td>
                  <td className="text-right py-3 px-4 text-gray-600">
                    {cat.count}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-gray-50">
                <td className="py-3 px-4 font-medium text-gray-900">Total</td>
                <td className="text-right py-3 px-4 font-bold text-gray-900">{formatCurrency(totalSpending)}</td>
                <td className="text-right py-3 px-4 text-gray-600">100%</td>
                <td className="text-right py-3 px-4 text-gray-600">{reportData?.summary?.expenseCount || 0}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>
    </div >
  );
};

export default Reports;


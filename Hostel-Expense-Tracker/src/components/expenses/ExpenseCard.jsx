import { formatCurrency, formatDate, getCategoryColor, getCategoryIcon, getRelativeTime } from '../../utils/helpers.js';
import { MoreHorizontal, Edit, Trash2, Eye } from 'lucide-react';
import { useState } from 'react';
import Card from '../common/Card.jsx';
import Badge from '../common/Badge.jsx';
import Button from '../common/Button.jsx';

const ExpenseCard = ({ expense, onEdit, onDelete, onView }) => {
  const [showMenu, setShowMenu] = useState(false);

  return (
    <Card hover className="relative">
      <div className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center text-xl">
              {getCategoryIcon(expense.category)}
            </div>
            <div>
              <h3 className="font-medium text-gray-900">{expense.title}</h3>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={expense.status === 'settled' ? 'success' : 'warning'}>
                  {expense.status}
                </Badge>
                <span className="text-xs text-gray-500">
                  {getRelativeTime(expense.createdAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-900">
              {formatCurrency(expense.amount)}
            </span>
            
            <div className="relative">
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="p-1 text-gray-400 hover:text-gray-600 rounded hover:bg-gray-100"
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>

              {showMenu && (
                <div className="absolute right-0 top-8 w-36 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-10">
                  <button
                    onClick={() => {
                      onView?.(expense);
                      setShowMenu(false);
                    }}
                    className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    <Eye className="w-4 h-4" />
                    View
                  </button>
                  <button
                    onClick={() => {
                      onEdit?.(expense);
                      setShowMenu(false);
                    }}
                    className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    <Edit className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      onDelete?.(expense);
                      setShowMenu(false);
                    }}
                    className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">Paid by</span>
            <span className="text-sm font-medium text-gray-900">
              {expense.paidBy?.name || 'Unknown'}
            </span>
          </div>
          
          <div className="flex items-center gap-1">
            <span className={`px-2 py-0.5 rounded text-xs font-medium ${getCategoryColor(expense.category)}`}>
              {expense.category}
            </span>
            <span className="text-xs text-gray-500">
              {formatDate(expense.date)}
            </span>
          </div>
        </div>

        {/* Split info */}
        {expense.splitDetails && expense.splitDetails.length > 0 && (
          <div className="mt-3 pt-3 border-t border-gray-100">
            <p className="text-xs text-gray-500">
              Split between {expense.splitDetails.length} people
              {expense.splitMethod === 'equal' && ' (equal)'}
            </p>
          </div>
        )}
      </div>
    </Card>
  );
};

export default ExpenseCard;


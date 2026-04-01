// Utility helper functions for the frontend

// Format currency
export const formatCurrency = (amount, currency = 'PKR') => {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(amount || 0);
};

// Format date
export const formatDate = (date) => {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

// Format date with time
export const formatDateTime = (date) => {
  if (!date) return '';
  return new Date(date).toLocaleString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// Get relative time
export const getRelativeTime = (date) => {
  if (!date) return '';
  const now = new Date();
  const then = new Date(date);
  const diffInSeconds = Math.floor((now - then) / 1000);
  
  if (diffInSeconds < 60) return 'just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
  
  return formatDate(date);
};

// Get category icon
export const getCategoryIcon = (category) => {
  const icons = {
    food: '🍔',
    groceries: '🛒',
    rent: '🏠',
    utilities: '💡',
    internet: '📶',
    cleaning: '🧹',
    supplies: '📦',
    entertainment: '🎮',
    transportation: '🚗',
    other: '📝'
  };
  return icons[category] || '📝';
};

// Get category color class
export const getCategoryColor = (category) => {
  const colors = {
    food: 'bg-orange-100 text-orange-700',
    groceries: 'bg-green-100 text-green-700',
    rent: 'bg-purple-100 text-purple-700',
    utilities: 'bg-yellow-100 text-yellow-700',
    internet: 'bg-blue-100 text-blue-700',
    cleaning: 'bg-cyan-100 text-cyan-700',
    supplies: 'bg-gray-100 text-gray-700',
    entertainment: 'bg-pink-100 text-pink-700',
    transportation: 'bg-indigo-100 text-indigo-700',
    other: 'bg-gray-100 text-gray-700'
  };
  return colors[category] || 'bg-gray-100 text-gray-700';
};

// Generate initials from name
export const getInitials = (name) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

// Truncate text
export const truncate = (text, maxLength = 50) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
};

// Validate email
export const isValidEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

// Generate unique ID
export const generateId = () => {
  return Math.random().toString(36).substr(2, 9);
};

// Debounce function
export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

// Calculate percentage
export const calculatePercentage = (value, total) => {
  if (total === 0) return 0;
  return ((value / total) * 100).toFixed(1);
};

// Sort array of objects by key
export const sortBy = (array, key, order = 'asc') => {
  return [...array].sort((a, b) => {
    if (a[key] < b[key]) return order === 'asc' ? -1 : 1;
    if (a[key] > b[key]) return order === 'asc' ? 1 : -1;
    return 0;
  });
};

// Group array by key
export const groupBy = (array, key) => {
  return array.reduce((groups, item) => {
    const group = item[key];
    groups[group] = groups[group] ?? [];
    groups[group].push(item);
    return groups;
  }, {});
};

// CN (classNames) helper
export const cn = (...classes) => {
  return classes.filter(Boolean).join(' ');
};

// Get status color
export const getStatusColor = (status) => {
  const colors = {
    pending: 'warning',
    partial: 'info',
    settled: 'success',
    completed: 'success',
    cancelled: 'danger',
    active: 'success',
    inactive: 'default'
  };
  return colors[status] || 'default';
};


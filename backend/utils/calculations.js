/**
 * Precision-safe arithmetic operations to avoid floating-point errors
 */

// Round to 2 decimal places
export const round = (num) => Math.round(num * 100) / 100;

// Add two numbers with precision
export const add = (num1, num2) => {
  const decimalPlaces = Math.max(getDecimalPlaces(num1), getDecimalPlaces(num2));
  const multiplier = Math.pow(10, decimalPlaces);
  return round((num1 * multiplier + num2 * multiplier) / multiplier);
};

// Subtract two numbers with precision
export const subtract = (num1, num2) => {
  const decimalPlaces = Math.max(getDecimalPlaces(num1), getDecimalPlaces(num2));
  const multiplier = Math.pow(10, decimalPlaces);
  return round((num1 * multiplier - num2 * multiplier) / multiplier);
};

// Multiply numbers with precision
export const multiply = (num1, num2) => {
  const decimalPlaces = getDecimalPlaces(num1) + getDecimalPlaces(num2);
  const multiplier = Math.pow(10, decimalPlaces);
  return round((num1 * num2 * multiplier) / multiplier);
};

// Divide numbers with precision
export const divide = (num1, num2) => {
  if (num2 === 0) throw new Error('Cannot divide by zero');
  const decimalPlaces = Math.max(getDecimalPlaces(num1), getDecimalPlaces(num2));
  const multiplier = Math.pow(10, decimalPlaces);
  return round((num1 * multiplier) / (num2 * multiplier));
};

// Get number of decimal places
export const getDecimalPlaces = (num) => {
  const str = num.toString();
  if (str.includes('.')) {
    return str.split('.')[1].length;
  }
  return 0;
};

// Split amount equally with precision handling
export const splitEqually = (totalAmount, numberOfPeople) => {
  const baseAmount = divide(totalAmount, numberOfPeople);
  const remainder = subtract(totalAmount, multiply(baseAmount, numberOfPeople));
  
  const shares = Array(numberOfPeople).fill(baseAmount);
  
  // Distribute remainder to first few people
  if (remainder > 0) {
    for (let i = 0; i < Math.round(remainder * 100); i++) {
      shares[i] = add(shares[i], 0.01);
    }
  }
  
  return shares;
};

// Calculate percentage share
export const calculatePercentageShare = (totalAmount, percentage) => {
  return round((totalAmount * percentage) / 100);
};

// Validate if amounts balance out
export const validateSplitTotal = (totalAmount, splitAmounts) => {
  const splitTotal = splitAmounts.reduce((sum, amount) => add(sum, amount), 0);
  return Math.abs(subtract(splitTotal, totalAmount)) < 0.02; // Allow 0.02 tolerance
};

// Format currency
export const formatCurrency = (amount, currency = 'PKR') => {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(amount);
};

// Format date for display
export const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

// Format date with time
export const formatDateTime = (date) => {
  return new Date(date).toLocaleString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// Get relative time (e.g., "2 hours ago")
export const getRelativeTime = (date) => {
  const now = new Date();
  const then = new Date(date);
  const diffInSeconds = Math.floor((now - then) / 1000);
  
  if (diffInSeconds < 60) return 'just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
  
  return formatDate(date);
};


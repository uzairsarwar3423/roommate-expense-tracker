import { body, param, query } from 'express-validator';

// User validation rules
export const userRegisterValidator = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email'),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role')
    .optional()
    .isIn(['admin', 'user']).withMessage('Role must be admin or user')
];

export const userLoginValidator = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email'),
  body('password')
    .notEmpty().withMessage('Password is required')
];

// Expense validation rules
export const expenseValidator = [
  body('title')
    .trim()
    .notEmpty().withMessage('Expense title is required')
    .isLength({ max: 100 }).withMessage('Title cannot exceed 100 characters'),
  body('amount')
    .notEmpty().withMessage('Amount is required')
    .isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('paidBy')
    .notEmpty().withMessage('Payer is required')
    .isMongoId().withMessage('Invalid payer ID'),
  body('splitMethod')
    .notEmpty().withMessage('Split method is required')
    .isIn(['equal', 'custom', 'percentage']).withMessage('Invalid split method'),
  body('category')
    .optional()
    .isIn([
      'food', 'groceries', 'rent', 'utilities', 'internet',
      'cleaning', 'supplies', 'entertainment', 'transportation', 'other'
    ]).withMessage('Invalid category'),
  body('currency')
    .optional()
    .isIn(['PKR', 'USD', 'EUR', 'GBP']).withMessage('Invalid currency'),
  body('date')
    .optional()
    .isISO8601().withMessage('Invalid date format'),
  body('participants')
    .optional()
    .isArray({ min: 1 }).withMessage('Participants must be a non-empty array'),
  body('participants.*')
    .optional()
    .isMongoId().withMessage('Invalid participant ID'),
  body('splitDetails')
    .optional()
    .isArray().withMessage('Split details must be an array'),
  body('splitDetails.*.user')
    .optional()
    .isMongoId().withMessage('Invalid user ID in split details'),
  body('splitDetails.*.share')
    .optional()
    .isFloat({ min: 0 }).withMessage('Share must be a positive number')
];

// Settlement validation rules
export const settlementValidator = [
  body('from')
    .notEmpty().withMessage('Payer is required')
    .isMongoId().withMessage('Invalid payer ID'),
  body('to')
    .notEmpty().withMessage('Payee is required')
    .isMongoId().withMessage('Invalid payee ID'),
  body('amount')
    .notEmpty().withMessage('Amount is required')
    .isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('method')
    .optional()
    .isIn(['cash', 'bank_transfer', 'mobile_payment', 'other']).withMessage('Invalid payment method'),
  body('date')
    .optional()
    .isISO8601().withMessage('Invalid date format'),
  body('notes')
    .optional()
    .isLength({ max: 500 }).withMessage('Notes cannot exceed 500 characters')
];

// Common validation rules
export const mongoIdValidator = [
  param('id')
    .isMongoId().withMessage('Invalid ID format')
];

export const paginationValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('sortBy')
    .optional()
    .isString(),
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
];

export const dateFilterValidator = [
  query('startDate')
    .optional()
    .isISO8601().withMessage('Invalid start date format'),
  query('endDate')
    .optional()
    .isISO8601().withMessage('Invalid end date format')
];


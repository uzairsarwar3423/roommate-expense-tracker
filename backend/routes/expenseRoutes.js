import express from 'express';
import {
  expenseValidator,
  mongoIdValidator,
  paginationValidator,
  dateFilterValidator
} from '../utils/validators.js';
import { protect } from '../middlewares/auth.js';
import {
  createExpense,
  getExpenses,
  getExpense,
  updateExpense,
  deleteExpense,
  getExpenseStats
} from '../controllers/expenseController.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Stats route
router.get('/stats/summary', dateFilterValidator, getExpenseStats);

// CRUD routes
router.route('/')
  .get(paginationValidator, getExpenses)
  .post(expenseValidator, createExpense);

router.route('/:id')
  .get(mongoIdValidator, getExpense)
  .put(mongoIdValidator, expenseValidator, updateExpense)
  .delete(mongoIdValidator, deleteExpense);

export default router;


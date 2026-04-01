import express from 'express';
import {
  settlementValidator,
  mongoIdValidator,
  paginationValidator,
  dateFilterValidator
} from '../utils/validators.js';
import { protect } from '../middlewares/auth.js';
import {
  createSettlement,
  getSettlements,
  getSettlement,
  deleteSettlement,
  getBalance,
  getSettlementHistory
} from '../controllers/settlementController.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Balance routes
router.get('/balance/:userId', mongoIdValidator, getBalance);
router.get('/history/:userId1/:userId2', mongoIdValidator, getSettlementHistory);

// CRUD routes
router.route('/')
  .get(paginationValidator, getSettlements)
  .post(settlementValidator, createSettlement);

router.route('/:id')
  .get(mongoIdValidator, getSettlement)
  .delete(mongoIdValidator, deleteSettlement);

export default router;


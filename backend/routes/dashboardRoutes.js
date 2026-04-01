import express from 'express';
import { protect } from '../middlewares/auth.js';
import {
  getDashboard,
  getReports,
  getSettlementSuggestions
} from '../controllers/dashboardController.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Dashboard routes
router.get('/', getDashboard);
router.get('/reports', getReports);
router.get('/settlements/suggestions', getSettlementSuggestions);

export default router;


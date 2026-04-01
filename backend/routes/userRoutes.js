import express from 'express';
import {
  userRegisterValidator,
  mongoIdValidator
} from '../utils/validators.js';
import { protect, authorize } from '../middlewares/auth.js';
import {
  createUser,
  getUsers,
  getUser,
  updateUser,
  deactivateUser,
  activateUser,
  getUserStats,
  deleteUser
} from '../controllers/userController.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Admin only routes
router.post('/', authorize('admin'), userRegisterValidator, createUser);
router.put('/:id/deactivate', authorize('admin'), mongoIdValidator, deactivateUser);
router.put('/:id/activate', authorize('admin'), mongoIdValidator, activateUser);

// User stats (admin or self)
router.get('/:id/stats', mongoIdValidator, getUserStats);

// General user routes
router.get('/', getUsers);
router.get('/:id', mongoIdValidator, getUser);
router.put('/:id', mongoIdValidator, updateUser);

// Admin only delete route
router.delete('/:id', protect, authorize('admin'), mongoIdValidator, deleteUser);

export default router;


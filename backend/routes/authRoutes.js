import express from 'express';
import {
  userRegisterValidator,
  userLoginValidator
} from '../utils/validators.js';
import { protect } from '../middlewares/auth.js';
import {
  registerUser,
  loginUser,
  getMe,
  logout,
  deleteAccount
} from '../controllers/authController.js';

const router = express.Router();

// Public routes
router.post('/register', userRegisterValidator, registerUser);
router.post('/login', userLoginValidator, loginUser);

// Protected routes
router.get('/me', protect, getMe);
router.post('/logout', protect, logout);
router.delete('/delete-account', protect, deleteAccount);

export default router;


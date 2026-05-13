import express from 'express';
import {
  login,
  register,
  getProfile,
  updateProfile,
  updateWorkspace
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getProfile);
router.patch('/me', protect, updateProfile);
router.patch('/workspace', protect, updateWorkspace);

export default router;

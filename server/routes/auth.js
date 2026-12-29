import express from 'express';
import { login, logout } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validateLogin } from '../middleware/validation.js';

const router = express.Router();

router.post('/login', validateLogin, login);
router.post('/logout', protect, logout);

export default router; 
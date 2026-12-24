import { Router } from 'express';
import validate from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import {
  signupRules,
  loginRules,
} from '../validations/authValidation.js';
import * as authController from '../controllers/authController.js';

const router = Router();

// ── Firebase Google Sign-In (verify Firebase ID token → create/login user) ──
router.post('/firebase-google', authLimiter, authController.firebaseGoogle);

// ── Sensitive routes protected by authLimiter ──────────────────────────────
router.post('/signup', authLimiter, signupRules, validate, authController.signup);
router.post('/login', authLimiter, loginRules, validate, authController.login);

// ── Token refresh (handled by globalLimiter, exempt from strict authLimiter) ───
router.post('/refresh-token', authController.refreshToken);

// ── Protected routes (require authentication) ──────────────────────────────
router.post('/logout', authenticate, authController.logout);

export default router;



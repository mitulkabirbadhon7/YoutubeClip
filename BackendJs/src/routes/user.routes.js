import { Router } from 'express';
import {
  registerUser,
  loginUser,
  logoutUser,
  refreshAccessToken,
  getCurrentUser,
  updateProfile
} from '../controllers/user.controller.js';
import { verifyJWT } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { authLimiter, standardLimiter } from '../middlewares/rateLimit.middleware.js';
import { registerSchema, loginSchema, updateProfileSchema } from '../utils/authSchemas.js';

const router = Router();

// Public auth routes with strict rate limiting
router.post('/register', authLimiter, validate(registerSchema), registerUser);
router.post('/login', authLimiter, validate(loginSchema), loginUser);
router.post('/refresh-token', authLimiter, refreshAccessToken);

// Protected user routes
router.post('/logout', standardLimiter, verifyJWT, logoutUser);
router
  .route('/me')
  .get(standardLimiter, verifyJWT, getCurrentUser)
  .patch(standardLimiter, verifyJWT, validate(updateProfileSchema), updateProfile);

export default router;
<<<<<<< HEAD

=======
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278

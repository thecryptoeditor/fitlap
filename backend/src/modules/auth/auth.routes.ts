import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { env } from '../../config/env';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import * as ctrl from './auth.controller';
import * as s from './auth.schemas';

// Brute-force protection on credential endpoints.
const credentialLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: env.isTest ? 1000 : 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many attempts, try again later' } },
});

export const authRouter = Router();

authRouter.post('/register', credentialLimiter, validate({ body: s.registerSchema }), ctrl.register);
authRouter.post('/login', credentialLimiter, validate({ body: s.loginSchema }), ctrl.login);
authRouter.post('/refresh', validate({ body: s.refreshSchema }), ctrl.refresh);
authRouter.post('/logout', validate({ body: s.refreshSchema }), ctrl.logout);
authRouter.post('/forgot-password', credentialLimiter, validate({ body: s.forgotPasswordSchema }), ctrl.forgotPassword);
authRouter.post('/reset-password', credentialLimiter, validate({ body: s.resetPasswordSchema }), ctrl.resetPassword);
authRouter.post('/change-password', authenticate, validate({ body: s.changePasswordSchema }), ctrl.changePassword);

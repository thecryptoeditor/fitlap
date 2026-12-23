import bcrypt from 'bcryptjs';
import { env } from '../../config/env';
import { RefreshToken } from '../../models/RefreshToken';
import { User, type UserDocument } from '../../models/User';
import { ApiError } from '../../utils/ApiError';
import { generateNumericCode, generateOpaqueToken, sha256, signAccessToken } from '../../utils/tokens';
import { serializeUser } from '../users/user.serializer';

const BCRYPT_ROUNDS = env.isTest ? 4 : 12;
const MAX_RESET_ATTEMPTS = 5;

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

async function issueTokens(userId: string, userAgent?: string): Promise<AuthTokens> {
  const refreshToken = generateOpaqueToken();
  await RefreshToken.create({
    user: userId,
    tokenHash: sha256(refreshToken),
    expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86_400_000),
    userAgent: userAgent?.slice(0, 200) ?? null,
  });
  return { accessToken: signAccessToken(userId), refreshToken };
}

function authResponse(user: UserDocument, tokens: AuthTokens) {
  return { user: serializeUser(user), ...tokens };
}

export async function register(input: { name: string; email: string; password: string }, userAgent?: string) {
  if (await User.exists({ email: input.email })) {
    throw ApiError.conflict('An account with this email already exists');
  }
  const user = await User.create({
    name: input.name,
    email: input.email,
    passwordHash: await bcrypt.hash(input.password, BCRYPT_ROUNDS),
  });
  return authResponse(user, await issueTokens(user.id, userAgent));
}

export async function login(input: { email: string; password: string }, userAgent?: string) {
  const user = await User.findOne({ email: input.email }).select('+passwordHash');
  // Same error for unknown email and wrong password so accounts can't be enumerated.
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password');
  }
  return authResponse(user, await issueTokens(user.id, userAgent));
}

/** Rotates the refresh token: the old one is consumed and a new pair is issued. */
export async function refresh(refreshToken: string, userAgent?: string): Promise<AuthTokens> {
  const stored = await RefreshToken.findOneAndDelete({ tokenHash: sha256(refreshToken) });
  if (!stored || stored.expiresAt < new Date()) {
    throw new ApiError(401, 'REFRESH_INVALID', 'Session expired, please log in again');
  }
  return issueTokens(stored.user.toString(), userAgent);
}

export async function logout(refreshToken: string) {
  await RefreshToken.deleteOne({ tokenHash: sha256(refreshToken) });
}

/**
 * Starts a password reset. Always succeeds (no account enumeration).
 * Returns the plain code so the caller can deliver it; in development it is exposed in the response.
 */
export async function forgotPassword(email: string): Promise<string | null> {
  const user = await User.findOne({ email });
  if (!user) return null;
  const code = generateNumericCode();
  user.set('passwordReset', {
    codeHash: sha256(`${user.id}:${code}`),
    expiresAt: new Date(Date.now() + env.PASSWORD_RESET_TTL_MINUTES * 60_000),
    attempts: 0,
  });
  await user.save();
  return code;
}

export async function resetPassword(input: { email: string; code: string; newPassword: string }) {
  const invalid = new ApiError(400, 'RESET_CODE_INVALID', 'The reset code is invalid or has expired');
  const user = await User.findOne({ email: input.email }).select('+passwordReset');
  const reset = user?.passwordReset;
  if (!user || !reset?.codeHash || !reset.expiresAt || reset.expiresAt < new Date()) throw invalid;

  if ((reset.attempts ?? 0) >= MAX_RESET_ATTEMPTS) {
    user.set('passwordReset', null);
    await user.save();
    throw new ApiError(429, 'RESET_LOCKED', 'Too many attempts. Request a new code.');
  }
  if (reset.codeHash !== sha256(`${user.id}:${input.code}`)) {
    user.set('passwordReset.attempts', (reset.attempts ?? 0) + 1);
    await user.save();
    throw invalid;
  }

  user.set({ passwordHash: await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS), passwordChangedAt: new Date(), passwordReset: null });
  await user.save();
  // Sign out every device after a reset.
  await RefreshToken.deleteMany({ user: user._id });
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw ApiError.notFound('User');
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new ApiError(400, 'INVALID_PASSWORD', 'Current password is incorrect');
  }
  user.set({ passwordHash: await bcrypt.hash(newPassword, BCRYPT_ROUNDS), passwordChangedAt: new Date() });
  await user.save();
}

export async function verifyPassword(userId: string, plain: string): Promise<boolean> {
  const user = await User.findById(userId).select('+passwordHash');
  return !!user && bcrypt.compare(plain, user.passwordHash);
}

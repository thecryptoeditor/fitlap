import fs from 'fs/promises';
import path from 'path';
import { UPLOAD_ROOT } from '../../middleware/upload';
import {
  FavouriteExercise,
  Exercise,
  FitnessGoal,
  PersonalRecord,
  RefreshToken,
  User,
  WeightRecord,
  Workout,
  WorkoutSession,
} from '../../models';
import { ApiError } from '../../utils/ApiError';
import { verifyPassword } from '../auth/auth.service';
import { recordWeight } from '../weight/weight.service';
import type { z } from 'zod';
import type { updateProfileSchema } from './user.schemas';
import { serializeUser } from './user.serializer';

type ProfileUpdate = z.infer<typeof updateProfileSchema>;

async function getUserDoc(userId: string) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User');
  return user;
}

export async function getProfile(userId: string) {
  return serializeUser(await getUserDoc(userId));
}

export async function updateProfile(userId: string, input: ProfileUpdate) {
  const { currentWeightKg, preferences, ...rest } = input;
  const user = await getUserDoc(userId);

  user.set(rest);
  if (preferences) {
    for (const [key, value] of Object.entries(preferences)) user.set(`preferences.${key}`, value);
  }
  await user.save();

  // A new current weight is logged as a weight record, so history and graphs stay consistent.
  if (currentWeightKg != null && currentWeightKg !== user.currentWeightKg) {
    await recordWeight(userId, { weightKg: currentWeightKg, unit: user.preferences?.unit ?? 'kg' });
  }
  return getProfile(userId);
}

function localAvatarPath(avatarUrl: string | null | undefined): string | null {
  if (!avatarUrl) return null;
  const marker = '/uploads/avatars/';
  const idx = avatarUrl.indexOf(marker);
  return idx === -1 ? null : path.join(UPLOAD_ROOT, 'avatars', path.basename(avatarUrl.slice(idx + marker.length)));
}

async function removeFile(filePath: string | null) {
  if (filePath) await fs.rm(filePath, { force: true });
}

export async function setAvatar(userId: string, file: Express.Multer.File | undefined) {
  if (!file) throw ApiError.badRequest('Attach an image in the "avatar" field');
  const user = await getUserDoc(userId);
  const previous = localAvatarPath(user.avatarUrl);
  // Stored as a path; the app adds the host it already uses for the API, so it works from any device.
  user.avatarUrl = `/uploads/avatars/${file.filename}`;
  await user.save();
  await removeFile(previous);
  return serializeUser(user);
}

export async function removeAvatar(userId: string) {
  const user = await getUserDoc(userId);
  await removeFile(localAvatarPath(user.avatarUrl));
  user.avatarUrl = null;
  await user.save();
  return serializeUser(user);
}

/** Permanently deletes the account and every record it owns. */
export async function deleteAccount(userId: string, password: string) {
  if (!(await verifyPassword(userId, password))) {
    throw new ApiError(400, 'INVALID_PASSWORD', 'Password is incorrect');
  }
  const user = await getUserDoc(userId);
  const owned = { user: user._id };
  await Promise.all([
    RefreshToken.deleteMany(owned),
    FavouriteExercise.deleteMany(owned),
    Workout.deleteMany(owned),
    WorkoutSession.deleteMany(owned),
    WeightRecord.deleteMany(owned),
    FitnessGoal.deleteMany(owned),
    PersonalRecord.deleteMany(owned),
    Exercise.deleteMany({ createdBy: user._id }),
  ]);
  await removeFile(localAvatarPath(user.avatarUrl));
  await user.deleteOne();
}

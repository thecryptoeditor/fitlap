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

/**
 * Photos are not stored anywhere yet, so a valid upload is accepted and the profile is
 * returned unchanged. When storage is added, save the file here and set user.avatarUrl.
 */
export async function setAvatar(userId: string, file: Express.Multer.File | undefined) {
  if (!file) throw ApiError.badRequest('Attach an image in the "avatar" field');
  return serializeUser(await getUserDoc(userId));
}

export async function removeAvatar(userId: string) {
  const user = await getUserDoc(userId);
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
  await user.deleteOne();
}

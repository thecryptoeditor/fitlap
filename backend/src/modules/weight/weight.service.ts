import { Types } from 'mongoose';
import { User } from '../../models/User';
import { WeightRecord } from '../../models/WeightRecord';
import type { WeightUnit } from '../../models/enums';

/**
 * Keeps User.currentWeightKg equal to the most recent WeightRecord, and sets
 * startingWeightKg from the earliest record when it was never set.
 * Call after any create/update/delete of weight records.
 */
export async function syncUserWeights(userId: string | Types.ObjectId) {
  const [latest, earliest] = await Promise.all([
    WeightRecord.findOne({ user: userId }).sort({ recordedAt: -1, createdAt: -1 }).lean(),
    WeightRecord.findOne({ user: userId }).sort({ recordedAt: 1, createdAt: 1 }).lean(),
  ]);
  const user = await User.findById(userId);
  if (!user) return;
  user.currentWeightKg = latest?.weightKg ?? null;
  if (user.startingWeightKg == null && earliest) user.startingWeightKg = earliest.weightKg;
  await user.save();
}

export async function recordWeight(
  userId: string,
  input: { weightKg: number; unit?: WeightUnit; recordedAt?: Date; note?: string },
) {
  const record = await WeightRecord.create({
    user: userId,
    weightKg: input.weightKg,
    unit: input.unit ?? 'kg',
    recordedAt: input.recordedAt ?? new Date(),
    note: input.note ?? '',
  });
  await syncUserWeights(userId);
  return record;
}

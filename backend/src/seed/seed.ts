/**
 * Seeds the global exercise library. Idempotent: upserts by slug, never touches
 * user-created custom exercises.
 *   npm run seed           → upsert library
 *   npm run seed -- --demo → also create a demo user (demo@fitness.app / Demo1234) with weight history
 */
import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { Exercise } from '../models/Exercise';
import { User } from '../models/User';
import { WeightRecord } from '../models/WeightRecord';
import { addDays, round } from '../utils/fitness';
import { SEED_EXERCISES } from './exercises.data';

export const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export async function seedExercises() {
  const ops = SEED_EXERCISES.map((ex) => ({
    updateOne: {
      filter: { slug: slugify(ex.name), createdBy: null },
      update: { $set: { ...ex, slug: slugify(ex.name), createdBy: null } },
      upsert: true,
    },
  }));
  const result = await Exercise.bulkWrite(ops);
  return { upserted: result.upsertedCount, modified: result.modifiedCount, total: SEED_EXERCISES.length };
}

async function seedDemoUser() {
  const email = 'demo@fitness.app';
  await User.deleteOne({ email });
  const user = await User.create({
    name: 'Alex Demo',
    email,
    passwordHash: await bcrypt.hash('Demo1234', 12),
    dateOfBirth: new Date('1995-06-15'),
    gender: 'prefer_not_to_say',
    heightCm: 178,
    targetWeightKg: 75,
    fitnessLevel: 'intermediate',
    fitnessGoals: ['lose_weight', 'build_muscle'],
    preferredWorkoutType: 'strength',
    onboardingCompleted: true,
  });
  await WeightRecord.deleteMany({ user: user._id });
  // ~90 days of gently declining weight with noise.
  const records = Array.from({ length: 30 }, (_, i) => ({
    user: user._id,
    weightKg: round(84 - i * 0.2 + (Math.random() - 0.5) * 0.8, 1),
    unit: 'kg' as const,
    recordedAt: addDays(new Date(), -(29 - i) * 3),
  }));
  await WeightRecord.insertMany(records);
  user.startingWeightKg = records[0].weightKg;
  user.currentWeightKg = records[records.length - 1].weightKg;
  await user.save();
  return email;
}

async function main() {
  await connectDatabase();
  const res = await seedExercises();
  console.log(`Exercises: ${res.total} in seed file, ${res.upserted} inserted, ${res.modified} updated`);
  if (process.argv.includes('--demo')) {
    const email = await seedDemoUser();
    console.log(`Demo user created: ${email} / Demo1234`);
  }
  await disconnectDatabase();
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

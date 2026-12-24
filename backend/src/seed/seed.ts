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
import { Workout } from '../models/Workout';
import { WorkoutSession } from '../models/WorkoutSession';
import { PersonalRecord } from '../models/PersonalRecord';
import { startSession } from '../modules/sessions/session.service';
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
  await seedDemoWorkouts(user.id);
  return email;
}

/** Two plans and ~3 weeks of alternating push/legs sessions with slowly increasing loads (so PRs show up). */
async function seedDemoWorkouts(userId: string) {
  await Promise.all([Workout.deleteMany({ user: userId }), WorkoutSession.deleteMany({ user: userId }), PersonalRecord.deleteMany({ user: userId })]);
  const bySlug = async (name: string) => {
    const ex = await Exercise.findOne({ slug: slugify(name), createdBy: null }).lean();
    if (!ex) throw new Error(`Seed exercise missing: ${name}`);
    return ex._id.toString();
  };
  const [bench, ohp, pushUp, squat, rdl, lunge] = await Promise.all(
    ['Barbell Bench Press', 'Overhead Press', 'Push-Up', 'Barbell Back Squat', 'Romanian Deadlift', 'Walking Lunge'].map((n) => bySlug(n).catch(() => null)),
  );
  const push = [bench, ohp, pushUp].filter(Boolean) as string[];
  const legs = [squat, rdl, lunge].filter(Boolean) as string[];
  const plannedSets = (reps: number, weightKg: number | null) => Array.from({ length: 3 }, () => ({ reps, weightKg, durationSeconds: null, restSeconds: 90 }));

  const [pushPlan, legPlan] = await Workout.create([
    { user: userId, name: 'Push Day', isTemplate: true, exercises: push.map((e, i) => ({ exercise: e, sets: plannedSets(i === 2 ? 15 : 8, i === 2 ? null : [60, 35][i]) })) },
    { user: userId, name: 'Leg Day', isTemplate: false, exercises: legs.map((e, i) => ({ exercise: e, sets: plannedSets(i === 2 ? 12 : 6, i === 2 ? 10 : [80, 60][i]) })) },
  ]);

  const set = (reps: number, weightKg: number | null) => ({ reps, weightKg, durationSeconds: null, distanceKm: null, restSeconds: 90, completed: true });
  for (let i = 0; i < 8; i++) {
    const day = addDays(new Date(), -(22 - i * 3)); // last one was yesterday
    day.setHours(18, 0, 0, 0);
    const isPush = i % 2 === 0;
    const step = Math.floor(i / 2) * 2.5;
    const ids = isPush ? push : legs;
    await startSession(userId, {
      status: 'completed',
      workoutId: (isPush ? pushPlan : legPlan).id,
      name: isPush ? 'Push Day' : 'Leg Day',
      startedAt: day,
      durationSeconds: 2700 + i * 120,
      notes: '',
      exercises: ids.map((e, j) => ({
        exercise: e,
        notes: '',
        sets: isPush
          ? j === 2 ? [set(15 + i, null), set(12 + i, null)] : [set(8, [60, 35][j] + step), set(8, [60, 35][j] + step), set(6, [60, 35][j] + step)]
          : j === 2 ? [set(12, 10 + step), set(12, 10 + step)] : [set(6, [80, 60][j] + step * 2), set(6, [80, 60][j] + step * 2), set(5, [80, 60][j] + step * 2)],
      })),
    });
  }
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

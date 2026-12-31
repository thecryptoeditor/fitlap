import { z } from 'zod';
import { DIFFICULTIES, EQUIPMENT, EXERCISE_CATEGORIES, EXERCISE_TYPES } from '../models/enums';
import exercises from './exercises.json';

/**
 * The global exercise library lives in exercises.json so it can be edited without touching code.
 * Every entry is checked here, so a typo in the file fails loudly instead of seeding bad data.
 * Images and videos are optional; the app shows a category illustration when they're missing.
 */
const seedExerciseSchema = z.strictObject({
  name: z.string().min(1),
  category: z.enum(EXERCISE_CATEGORIES),
  primaryMuscle: z.string().min(1),
  secondaryMuscles: z.array(z.string()),
  description: z.string().min(1),
  instructions: z.array(z.string()).min(1),
  tips: z.array(z.string()).optional(),
  difficulty: z.enum(DIFFICULTIES),
  equipment: z.array(z.enum(EQUIPMENT)).min(1),
  type: z.enum(EXERCISE_TYPES),
  recommendedSets: z.number().int().positive(),
  recommendedReps: z.string().min(1),
  restSeconds: z.number().int().nonnegative(),
});

export type SeedExercise = z.infer<typeof seedExerciseSchema>;

const parsed = z.array(seedExerciseSchema).safeParse(exercises);
if (!parsed.success) {
  throw new Error(`exercises.json is invalid:\n${z.prettifyError(parsed.error)}`);
}

const names = new Set<string>();
for (const ex of parsed.data) {
  if (names.has(ex.name)) throw new Error(`exercises.json has a duplicate exercise name: ${ex.name}`);
  names.add(ex.name);
}

export const SEED_EXERCISES: SeedExercise[] = parsed.data;

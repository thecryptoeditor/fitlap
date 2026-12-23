import { z } from 'zod';
import { FITNESS_GOALS, FITNESS_LEVELS, GENDERS, WEIGHT_UNITS, WORKOUT_TYPES } from '../../models/enums';

const weightKg = z.number().min(20).max(500);

/** All weights are kilograms; the app converts from the user's preferred unit before sending. */
export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    dateOfBirth: z.coerce
      .date()
      .refine((d) => d < new Date(), 'Date of birth must be in the past')
      .refine((d) => d.getFullYear() > 1900, 'Invalid date of birth')
      .nullable(),
    gender: z.enum(GENDERS).nullable(),
    heightCm: z.number().min(50).max(272).nullable(),
    currentWeightKg: weightKg,
    startingWeightKg: weightKg.nullable(),
    targetWeightKg: weightKg.nullable(),
    fitnessLevel: z.enum(FITNESS_LEVELS),
    fitnessGoals: z.array(z.enum(FITNESS_GOALS)).max(FITNESS_GOALS.length),
    preferredWorkoutType: z.enum(WORKOUT_TYPES),
    onboardingCompleted: z.boolean(),
    preferences: z
      .object({
        unit: z.enum(WEIGHT_UNITS),
        weeklyWorkoutGoal: z.number().int().min(1).max(14),
        dailyActivityGoalMinutes: z.number().int().min(5).max(600),
        defaultRestSeconds: z.number().int().min(0).max(900),
      })
      .partial(),
  })
  .partial()
  .strict();

export const deleteAccountSchema = z.object({ password: z.string().min(1) });

/** Shared enum values. Mirrored in mobile/src/types/api.ts. */
export const EXERCISE_CATEGORIES = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'legs', 'abs', 'cardio', 'full_body'] as const;
export const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'] as const;
export const EQUIPMENT = ['none', 'barbell', 'dumbbell', 'kettlebell', 'machine', 'cable', 'bands', 'bench', 'pull_up_bar', 'cardio_machine', 'other'] as const;
export const EXERCISE_TYPES = ['strength', 'cardio', 'bodyweight'] as const;

export const GENDERS = ['male', 'female', 'other', 'prefer_not_to_say'] as const;
export const FITNESS_LEVELS = DIFFICULTIES;
export const FITNESS_GOALS = ['lose_weight', 'build_muscle', 'increase_strength', 'improve_endurance', 'stay_fit', 'improve_flexibility'] as const;
export const WORKOUT_TYPES = ['strength', 'cardio', 'bodyweight', 'hiit', 'mixed'] as const;
export const WEIGHT_UNITS = ['kg', 'lbs'] as const;

export const GOAL_TYPES = ['target_weight', 'weekly_workouts', 'exercise_strength', 'exercise_reps', 'daily_activity'] as const;
export const GOAL_STATUSES = ['active', 'completed', 'abandoned'] as const;
export const RECORD_TYPES = ['max_weight', 'max_reps', 'max_volume', 'estimated_1rm'] as const;
export const SESSION_STATUSES = ['in_progress', 'completed'] as const;

export type ExerciseCategory = (typeof EXERCISE_CATEGORIES)[number];
export type WeightUnit = (typeof WEIGHT_UNITS)[number];

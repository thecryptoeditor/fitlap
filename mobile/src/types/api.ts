/** Types mirroring the backend API (backend/src/models/enums.ts and serializers). Weights are always kg. */

export const EXERCISE_CATEGORIES = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'legs', 'abs', 'cardio', 'full_body'] as const;
export const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'] as const;
export const EQUIPMENT = ['none', 'barbell', 'dumbbell', 'kettlebell', 'machine', 'cable', 'bands', 'bench', 'pull_up_bar', 'cardio_machine', 'other'] as const;
export const EXERCISE_TYPES = ['strength', 'cardio', 'bodyweight'] as const;
export const GENDERS = ['male', 'female', 'other', 'prefer_not_to_say'] as const;
export const FITNESS_GOALS = ['lose_weight', 'build_muscle', 'increase_strength', 'improve_endurance', 'stay_fit', 'improve_flexibility'] as const;
export const WORKOUT_TYPES = ['strength', 'cardio', 'bodyweight', 'hiit', 'mixed'] as const;
export const EXERCISE_SORTS = ['name', '-name', 'difficulty', '-difficulty', 'newest'] as const;

export type ExerciseCategory = (typeof EXERCISE_CATEGORIES)[number];
export type Difficulty = (typeof DIFFICULTIES)[number];
export type Equipment = (typeof EQUIPMENT)[number];
export type ExerciseType = (typeof EXERCISE_TYPES)[number];
export type Gender = (typeof GENDERS)[number];
export type FitnessGoal = (typeof FITNESS_GOALS)[number];
export type WorkoutType = (typeof WORKOUT_TYPES)[number];
export type ExerciseSort = (typeof EXERCISE_SORTS)[number];
export type WeightUnit = 'kg' | 'lbs';
export type BmiCategory = 'underweight' | 'normal' | 'overweight' | 'obese';

export interface ApiEnvelope<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorBody {
  success: false;
  error: { code: string; message: string; details?: { path?: string; message: string }[] };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
}

export interface Paginated<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface UserPreferences {
  unit: WeightUnit;
  weeklyWorkoutGoal: number;
  dailyActivityGoalMinutes: number;
  defaultRestSeconds: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  dateOfBirth: string | null;
  age: number | null;
  gender: Gender | null;
  heightCm: number | null;
  startingWeightKg: number | null;
  currentWeightKg: number | null;
  targetWeightKg: number | null;
  weightToGoKg: number | null;
  weightProgressPercent: number | null;
  bmi: number | null;
  bmiCategory: BmiCategory | null;
  fitnessLevel: Difficulty;
  fitnessGoals: FitnessGoal[];
  preferredWorkoutType: WorkoutType;
  preferences: UserPreferences;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ProfileUpdate = Partial<{
  name: string;
  dateOfBirth: string | null;
  gender: Gender | null;
  heightCm: number | null;
  currentWeightKg: number;
  startingWeightKg: number | null;
  targetWeightKg: number | null;
  fitnessLevel: Difficulty;
  fitnessGoals: FitnessGoal[];
  preferredWorkoutType: WorkoutType;
  onboardingCompleted: boolean;
  preferences: Partial<UserPreferences>;
}>;

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface ExerciseSummary {
  id: string;
  name: string;
  slug: string;
  category: ExerciseCategory;
  primaryMuscle: string;
  secondaryMuscles: string[];
  description: string;
  difficulty: Difficulty;
  equipment: Equipment[];
  type: ExerciseType;
  recommendedSets: number;
  recommendedReps: string;
  restSeconds: number;
  imageUrl: string | null;
  videoUrl: string | null;
  isCustom: boolean;
  isOwner: boolean;
  isFavourite: boolean;
}

export interface Exercise extends ExerciseSummary {
  instructions: string[];
  tips: string[];
}

export interface ExerciseFilters {
  search?: string;
  category?: ExerciseCategory[];
  equipment?: Equipment[];
  difficulty?: Difficulty[];
  type?: ExerciseType[];
  favourites?: boolean;
  sort?: ExerciseSort;
}

export interface CategoryCount {
  category: ExerciseCategory;
  count: number;
}

export interface Favourite {
  id: string;
  collections: string[];
  createdAt: string;
  exercise: ExerciseSummary;
}

export interface DashboardDay {
  date: string; // YYYY-MM-DD (local)
  label: string;
  workouts: number;
  durationSeconds: number;
  volumeKg: number;
}

export interface Totals {
  workouts: number;
  durationSeconds: number;
  sets: number;
  reps: number;
  volumeKg: number;
}

export interface Dashboard {
  user: { name: string; avatarUrl: string | null; unit: WeightUnit };
  weight: {
    currentKg: number | null;
    targetKg: number | null;
    startingKg: number | null;
    differenceKg: number | null;
    progressPercent: number | null;
    bmi: number | null;
    bmiCategory: BmiCategory | null;
    change30dKg: number | null;
    trend: { date: string; weightKg: number }[];
  };
  today: Totals & { activeMinutes: number };
  week: Totals & { goal: number; days: DashboardDay[] };
  totals: Totals & { personalRecords: number };
  dailyGoals: { key: string; label: string; current: number; target: number; unit: string }[];
  recentActivities: {
    id: string;
    name: string;
    startedAt: string;
    completedAt: string | null;
    durationSeconds: number;
    totalSets: number;
    totalReps: number;
    totalVolumeKg: number;
    exerciseCount: number;
    categories: ExerciseCategory[];
  }[];
  recentRecords: {
    id: string;
    exerciseName: string;
    type: string;
    value: number;
    weightKg: number | null;
    reps: number | null;
    achievedAt: string;
  }[];
}

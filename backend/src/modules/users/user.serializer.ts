import type { UserDocument } from '../../models/User';
import { ageFromDob, bmiCategory, calculateBmi, progressTowards, round } from '../../utils/fitness';

/** Public representation of a user, including derived fields (age, BMI, weight progress). */
export function serializeUser(user: UserDocument) {
  const bmi = calculateBmi(user.currentWeightKg, user.heightCm);
  return {
    id: user.id as string,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl ?? null,
    dateOfBirth: user.dateOfBirth ?? null,
    age: ageFromDob(user.dateOfBirth),
    gender: user.gender ?? null,
    heightCm: user.heightCm ?? null,
    startingWeightKg: user.startingWeightKg ?? null,
    currentWeightKg: user.currentWeightKg ?? null,
    targetWeightKg: user.targetWeightKg ?? null,
    weightToGoKg:
      user.currentWeightKg != null && user.targetWeightKg != null ? round(user.targetWeightKg - user.currentWeightKg, 1) : null,
    weightProgressPercent: progressTowards(user.startingWeightKg, user.currentWeightKg, user.targetWeightKg),
    bmi,
    bmiCategory: bmiCategory(bmi),
    fitnessLevel: user.fitnessLevel,
    fitnessGoals: user.fitnessGoals,
    preferredWorkoutType: user.preferredWorkoutType,
    preferences: {
      unit: user.preferences?.unit ?? 'kg',
      weeklyWorkoutGoal: user.preferences?.weeklyWorkoutGoal ?? 3,
      dailyActivityGoalMinutes: user.preferences?.dailyActivityGoalMinutes ?? 30,
      defaultRestSeconds: user.preferences?.defaultRestSeconds ?? 90,
    },
    onboardingCompleted: user.onboardingCompleted,
    createdAt: user.get('createdAt') as Date,
    updatedAt: user.get('updatedAt') as Date,
  };
}

export type PublicUser = ReturnType<typeof serializeUser>;

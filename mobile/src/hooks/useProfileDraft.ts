import { useMemo, useState } from 'react';
import type { Difficulty, FitnessGoal, Gender, ProfileUpdate, User, WeightUnit, WorkoutType } from '../types/api';
import { kgToUnit, parseDecimal, round, unitToKg } from '../utils/format';

/**
 * Editable copy of the profile used by Onboarding and Edit Profile.
 * Weight inputs are strings in the user's chosen unit; `build()` validates and converts to kg.
 */
export interface ProfileDraft {
  name: string;
  dateOfBirth: Date | null;
  gender: Gender | null;
  heightCm: string;
  currentWeight: string;
  targetWeight: string;
  unit: WeightUnit;
  fitnessLevel: Difficulty;
  fitnessGoals: FitnessGoal[];
  preferredWorkoutType: WorkoutType;
  weeklyWorkoutGoal: number;
}

const toInput = (kg: number | null, unit: WeightUnit) => (kg == null ? '' : String(round(kgToUnit(kg, unit), 1)));

export function useProfileDraft(user: User) {
  const [draft, setDraft] = useState<ProfileDraft>(() => ({
    name: user.name,
    dateOfBirth: user.dateOfBirth ? new Date(user.dateOfBirth) : null,
    gender: user.gender,
    heightCm: user.heightCm ? String(user.heightCm) : '',
    currentWeight: toInput(user.currentWeightKg, user.preferences.unit),
    targetWeight: toInput(user.targetWeightKg, user.preferences.unit),
    unit: user.preferences.unit,
    fitnessLevel: user.fitnessLevel,
    fitnessGoals: user.fitnessGoals,
    preferredWorkoutType: user.preferredWorkoutType,
    weeklyWorkoutGoal: user.preferences.weeklyWorkoutGoal,
  }));
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileDraft, string>>>({});

  const set = <K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  /** Switching units converts the typed weights so the values stay physically the same. */
  const setUnit = (unit: WeightUnit) => {
    setDraft((d) => {
      if (d.unit === unit) return d;
      const conv = (s: string) => {
        const n = parseDecimal(s);
        return n == null ? s : String(round(kgToUnit(unitToKg(n, d.unit), unit), 1));
      };
      return { ...d, unit, currentWeight: conv(d.currentWeight), targetWeight: conv(d.targetWeight) };
    });
  };

  const weightRange = useMemo(() => (draft.unit === 'kg' ? [20, 500] : [45, 1100]), [draft.unit]);

  /** Validates the given fields; returns the API payload or null if invalid. */
  const build = (fields: (keyof ProfileDraft)[]): ProfileUpdate | null => {
    const next: typeof errors = {};
    const out: ProfileUpdate = {};
    const has = (k: keyof ProfileDraft) => fields.includes(k);

    if (has('name')) {
      if (!draft.name.trim()) next.name = 'Name is required';
      else out.name = draft.name.trim();
    }
    if (has('dateOfBirth')) out.dateOfBirth = draft.dateOfBirth ? draft.dateOfBirth.toISOString() : null;
    if (has('gender')) out.gender = draft.gender;
    if (has('heightCm')) {
      const h = parseDecimal(draft.heightCm);
      if (draft.heightCm && (h == null || h < 50 || h > 272)) next.heightCm = 'Height must be between 50 and 272 cm';
      else out.heightCm = h;
    }
    const weight = (key: 'currentWeight' | 'targetWeight', labelText: string) => {
      const v = parseDecimal(draft[key]);
      if (draft[key] && (v == null || v < weightRange[0] || v > weightRange[1])) {
        next[key] = `${labelText} must be between ${weightRange[0]} and ${weightRange[1]} ${draft.unit}`;
        return undefined;
      }
      return v == null ? null : round(unitToKg(v, draft.unit), 2);
    };
    if (has('currentWeight')) {
      const kg = weight('currentWeight', 'Weight');
      if (kg != null) out.currentWeightKg = kg;
    }
    if (has('targetWeight')) {
      const kg = weight('targetWeight', 'Target');
      if (kg !== undefined) out.targetWeightKg = kg;
    }
    if (has('fitnessLevel')) out.fitnessLevel = draft.fitnessLevel;
    if (has('fitnessGoals')) out.fitnessGoals = draft.fitnessGoals;
    if (has('preferredWorkoutType')) out.preferredWorkoutType = draft.preferredWorkoutType;
    if (has('unit') || has('weeklyWorkoutGoal')) {
      out.preferences = {
        ...(has('unit') ? { unit: draft.unit } : {}),
        ...(has('weeklyWorkoutGoal') ? { weeklyWorkoutGoal: draft.weeklyWorkoutGoal } : {}),
      };
    }

    setErrors(next);
    return Object.keys(next).length ? null : out;
  };

  return { draft, set, setUnit, errors, build };
}

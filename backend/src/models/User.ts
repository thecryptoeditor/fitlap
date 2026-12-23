import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { FITNESS_GOALS, FITNESS_LEVELS, GENDERS, WEIGHT_UNITS, WORKOUT_TYPES } from './enums';

const preferencesSchema = new Schema(
  {
    unit: { type: String, enum: WEIGHT_UNITS, default: 'kg' },
    weeklyWorkoutGoal: { type: Number, min: 1, max: 14, default: 3 },
    dailyActivityGoalMinutes: { type: Number, min: 5, max: 600, default: 30 },
    defaultRestSeconds: { type: Number, min: 0, max: 900, default: 90 },
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    passwordChangedAt: { type: Date, select: false },

    avatarUrl: { type: String, default: null },
    dateOfBirth: { type: Date, default: null },
    gender: { type: String, enum: GENDERS, default: null },
    heightCm: { type: Number, min: 50, max: 272, default: null },

    // currentWeightKg mirrors the latest WeightRecord and is kept in sync by the weight service.
    startingWeightKg: { type: Number, min: 20, max: 500, default: null },
    currentWeightKg: { type: Number, min: 20, max: 500, default: null },
    targetWeightKg: { type: Number, min: 20, max: 500, default: null },

    fitnessLevel: { type: String, enum: FITNESS_LEVELS, default: 'beginner' },
    fitnessGoals: { type: [{ type: String, enum: FITNESS_GOALS }], default: [] },
    preferredWorkoutType: { type: String, enum: WORKOUT_TYPES, default: 'mixed' },
    preferences: { type: preferencesSchema, default: () => ({}) },
    onboardingCompleted: { type: Boolean, default: false },

    passwordReset: {
      type: new Schema(
        { codeHash: String, expiresAt: Date, attempts: { type: Number, default: 0 } },
        { _id: false },
      ),
      select: false,
      default: null,
    },
  },
  { timestamps: true },
);

export type UserAttrs = InferSchemaType<typeof userSchema>;
export type UserDocument = HydratedDocument<UserAttrs>;
export const User = model('User', userSchema);

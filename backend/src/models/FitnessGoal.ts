import { Schema, model, type InferSchemaType } from 'mongoose';
import { GOAL_STATUSES, GOAL_TYPES } from './enums';

const fitnessGoalSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: GOAL_TYPES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    exercise: { type: Schema.Types.ObjectId, ref: 'Exercise', default: null }, // for exercise_* goals
    startValue: { type: Number, default: null },
    targetValue: { type: Number, required: true },
    unit: { type: String, default: '' }, // kg, workouts/week, reps, minutes
    deadline: { type: Date, default: null },
    status: { type: String, enum: GOAL_STATUSES, default: 'active' },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

fitnessGoalSchema.index({ user: 1, status: 1, createdAt: -1 });

export type FitnessGoalAttrs = InferSchemaType<typeof fitnessGoalSchema>;
export const FitnessGoal = model('FitnessGoal', fitnessGoalSchema);

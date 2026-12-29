import { Schema, model, type InferSchemaType } from 'mongoose';
import { RECORD_TYPES } from './enums';

/**
 * Personal record history. Each time a record is beaten a new document is added,
 * so the latest per (user, exercise, type) is the current PR and older ones form the achievement history.
 */
const personalRecordSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    exercise: { type: Schema.Types.ObjectId, ref: 'Exercise', required: true },
    exerciseName: { type: String, required: true },
    type: { type: String, enum: RECORD_TYPES, required: true },
    value: { type: Number, required: true },
    weightKg: { type: Number, default: null },
    reps: { type: Number, default: null },
    previousValue: { type: Number, default: null },
    session: { type: Schema.Types.ObjectId, ref: 'WorkoutSession', default: null },
    achievedAt: { type: Date, required: true },
  },
  { timestamps: true },
);

personalRecordSchema.index({ user: 1, exercise: 1, type: 1, value: -1 });
personalRecordSchema.index({ user: 1, achievedAt: -1 });

export type PersonalRecordAttrs = InferSchemaType<typeof personalRecordSchema>;
export const PersonalRecord = model('PersonalRecord', personalRecordSchema);

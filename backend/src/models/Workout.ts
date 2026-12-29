import { Schema, model, type InferSchemaType } from 'mongoose';

/** Planned set inside a workout plan/template. */
const plannedSetSchema = new Schema(
  {
    reps: { type: Number, min: 0, max: 1000, default: null },
    weightKg: { type: Number, min: 0, max: 1000, default: null },
    durationSeconds: { type: Number, min: 0, default: null },
    restSeconds: { type: Number, min: 0, max: 900, default: null },
  },
  { _id: false },
);

const workoutExerciseSchema = new Schema(
  {
    exercise: { type: Schema.Types.ObjectId, ref: 'Exercise', required: true },
    sets: { type: [plannedSetSchema], default: [] },
    notes: { type: String, default: '', maxlength: 500 },
  },
  { _id: true },
);

/** A user-defined workout (plan). `isTemplate` marks reusable templates. */
const workoutSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    notes: { type: String, default: '', maxlength: 2000 },
    exercises: { type: [workoutExerciseSchema], default: [] },
    isTemplate: { type: Boolean, default: false },
    lastPerformedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

workoutSchema.index({ user: 1, updatedAt: -1 });
workoutSchema.index({ user: 1, isTemplate: 1 });

export type WorkoutAttrs = InferSchemaType<typeof workoutSchema>;
export const Workout = model('Workout', workoutSchema);

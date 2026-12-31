import { Schema, model, type InferSchemaType } from 'mongoose';
import { EXERCISE_CATEGORIES, EXERCISE_TYPES, SESSION_STATUSES } from './enums';

const performedSetSchema = new Schema(
  {
    reps: { type: Number, min: 0, max: 1000, default: null },
    weightKg: { type: Number, min: 0, max: 1000, default: null },
    durationSeconds: { type: Number, min: 0, default: null },
    distanceKm: { type: Number, min: 0, default: null },
    restSeconds: { type: Number, min: 0, max: 900, default: null },
    completed: { type: Boolean, default: true },
  },
  { _id: false },
);

const sessionExerciseSchema = new Schema(
  {
    exercise: { type: Schema.Types.ObjectId, ref: 'Exercise', required: true },
    // Snapshots keep history readable even if the exercise is later edited/removed.
    exerciseName: { type: String, required: true },
    category: { type: String, enum: EXERCISE_CATEGORIES, required: true },
    exerciseType: { type: String, enum: EXERCISE_TYPES, default: 'strength' },
    sets: { type: [performedSetSchema], default: [] },
    notes: { type: String, default: '', maxlength: 500 },
  },
  { _id: true },
);

/** A performed workout (live session or completed history entry). */
const workoutSessionSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    workout: { type: Schema.Types.ObjectId, ref: 'Workout', default: null },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    status: { type: String, enum: SESSION_STATUSES, default: 'in_progress' },
    startedAt: { type: Date, required: true, default: () => new Date() },
    completedAt: { type: Date, default: null },
    durationSeconds: { type: Number, min: 0, default: 0 },
    exercises: { type: [sessionExerciseSchema], default: [] },
    notes: { type: String, default: '', maxlength: 2000 },
    // Denormalized totals, recomputed whenever the session is saved.
    totalSets: { type: Number, default: 0 },
    totalReps: { type: Number, default: 0 },
    totalVolumeKg: { type: Number, default: 0 },
  },
  { timestamps: true },
);

workoutSessionSchema.index({ user: 1, startedAt: -1 });
workoutSessionSchema.index({ user: 1, status: 1, startedAt: -1 });
workoutSessionSchema.index({ user: 1, 'exercises.exercise': 1 });

workoutSessionSchema.pre('save', function () {
  let sets = 0;
  let reps = 0;
  let volume = 0;
  for (const ex of this.exercises) {
    for (const s of ex.sets) {
      if (!s.completed) continue;
      sets += 1;
      reps += s.reps ?? 0;
      volume += (s.reps ?? 0) * (s.weightKg ?? 0);
    }
  }
  this.totalSets = sets;
  this.totalReps = reps;
  this.totalVolumeKg = Math.round(volume * 10) / 10;
});

export type WorkoutSessionAttrs = InferSchemaType<typeof workoutSessionSchema>;
export const WorkoutSession = model('WorkoutSession', workoutSessionSchema);

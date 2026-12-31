import { Schema, model } from 'mongoose';

/** A user's favourited exercise. `collections` holds names of custom collections it belongs to. */
const favouriteExerciseSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    exercise: { type: Schema.Types.ObjectId, ref: 'Exercise', required: true },
    collections: { type: [String], default: [] },
  },
  { timestamps: true },
);

favouriteExerciseSchema.index({ user: 1, exercise: 1 }, { unique: true });
favouriteExerciseSchema.index({ user: 1, createdAt: -1 });

export const FavouriteExercise = model('FavouriteExercise', favouriteExerciseSchema);

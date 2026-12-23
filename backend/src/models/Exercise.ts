import { Schema, Types, model, type InferSchemaType } from 'mongoose';
import { DIFFICULTIES, EQUIPMENT, EXERCISE_CATEGORIES, EXERCISE_TYPES } from './enums';

const exerciseSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: { type: String, enum: EXERCISE_CATEGORIES, required: true },
    primaryMuscle: { type: String, required: true, trim: true },
    secondaryMuscles: { type: [String], default: [] },
    description: { type: String, default: '' },
    instructions: { type: [String], default: [] },
    tips: { type: [String], default: [] },
    difficulty: { type: String, enum: DIFFICULTIES, required: true },
    equipment: { type: [{ type: String, enum: EQUIPMENT }], default: ['none'] },
    type: { type: String, enum: EXERCISE_TYPES, required: true },
    recommendedSets: { type: Number, min: 1, max: 20, default: 3 },
    recommendedReps: { type: String, default: '8-12' }, // e.g. "8-12", "30 sec", "1 km"
    restSeconds: { type: Number, min: 0, max: 900, default: 60 },
    imageUrl: { type: String, default: null },
    videoUrl: { type: String, default: null },
    // Global library exercises have createdBy = null; user-created custom ones are private to the creator.
    createdBy: { type: Types.ObjectId, ref: 'User', default: null, index: true },
  },
  { timestamps: true },
);

exerciseSchema.index({ name: 'text', primaryMuscle: 'text', secondaryMuscles: 'text' }, { weights: { name: 5, primaryMuscle: 2 } });
exerciseSchema.index({ category: 1, difficulty: 1 });
exerciseSchema.index({ equipment: 1 });
exerciseSchema.index({ name: 1 });

export type ExerciseAttrs = InferSchemaType<typeof exerciseSchema>;
export const Exercise = model('Exercise', exerciseSchema);

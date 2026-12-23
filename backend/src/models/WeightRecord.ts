import { Schema, Types, model, type InferSchemaType } from 'mongoose';
import { WEIGHT_UNITS } from './enums';

/** A body-weight measurement. Always stored in kg; `unit` remembers what the user entered. */
const weightRecordSchema = new Schema(
  {
    user: { type: Types.ObjectId, ref: 'User', required: true },
    weightKg: { type: Number, required: true, min: 20, max: 500 },
    unit: { type: String, enum: WEIGHT_UNITS, default: 'kg' },
    recordedAt: { type: Date, required: true },
    note: { type: String, default: '', maxlength: 300 },
  },
  { timestamps: true },
);

weightRecordSchema.index({ user: 1, recordedAt: -1 });

export type WeightRecordAttrs = InferSchemaType<typeof weightRecordSchema>;
export const WeightRecord = model('WeightRecord', weightRecordSchema);

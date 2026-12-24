import { Types } from 'mongoose';
import { User } from '../../models/User';
import { WeightRecord } from '../../models/WeightRecord';
import type { WeightUnit } from '../../models/enums';
import { ApiError } from '../../utils/ApiError';
import { addDays, bmiCategory, calculateBmi, progressTowards, round, startOfDay } from '../../utils/fitness';
import { paginationMeta } from '../../utils/response';
import type { CreateWeightInput, UpdateWeightInput, WeightRange, WeightStatsQuery } from './weight.schemas';

/**
 * Keeps User.currentWeightKg equal to the most recent WeightRecord, and sets
 * startingWeightKg from the earliest record when it was never set.
 * Call after any create/update/delete of weight records.
 */
export async function syncUserWeights(userId: string | Types.ObjectId) {
  const [latest, earliest] = await Promise.all([
    WeightRecord.findOne({ user: userId }).sort({ recordedAt: -1, createdAt: -1 }).lean(),
    WeightRecord.findOne({ user: userId }).sort({ recordedAt: 1, createdAt: 1 }).lean(),
  ]);
  const user = await User.findById(userId);
  if (!user) return;
  user.currentWeightKg = latest?.weightKg ?? null;
  if (user.startingWeightKg == null && earliest) user.startingWeightKg = earliest.weightKg;
  await user.save();
}

export async function recordWeight(
  userId: string,
  input: { weightKg: number; unit?: WeightUnit; recordedAt?: Date; note?: string },
) {
  const record = await WeightRecord.create({
    user: userId,
    weightKg: round(input.weightKg, 2),
    unit: input.unit ?? 'kg',
    recordedAt: input.recordedAt ?? new Date(),
    note: input.note ?? '',
  });
  await syncUserWeights(userId);
  return record;
}

interface RecordLike {
  _id: Types.ObjectId;
  weightKg: number;
  unit?: string | null;
  recordedAt: Date;
  note?: string | null;
  createdAt?: Date;
}

function serialize(r: RecordLike, previous?: RecordLike | null) {
  return {
    id: r._id.toString(),
    weightKg: r.weightKg,
    unit: (r.unit ?? 'kg') as WeightUnit,
    recordedAt: r.recordedAt,
    note: r.note ?? '',
    createdAt: r.createdAt,
    // Change since the previous (older) record; null for the very first entry.
    changeKg: previous ? round(r.weightKg - previous.weightKg, 2) : null,
  };
}

async function ownedRecord(userId: string, id: string) {
  const record = await WeightRecord.findOne({ _id: id, user: userId });
  if (!record) throw ApiError.notFound('Weight record');
  return record;
}

/** Newest first, each entry annotated with its change since the previous one. */
export async function listWeights(userId: string, page: number, limit: number) {
  const filter = { user: userId };
  const [rows, total] = await Promise.all([
    // One extra row so the last item on the page can still show its change.
    WeightRecord.find(filter).sort({ recordedAt: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit + 1).lean(),
    WeightRecord.countDocuments(filter),
  ]);
  const items = rows.slice(0, limit).map((r, i) => serialize(r, rows[i + 1]));
  return { items, meta: paginationMeta(page, limit, total) };
}

export async function getWeight(userId: string, id: string) {
  const record = await ownedRecord(userId, id);
  const previous = await WeightRecord.findOne({
    user: userId,
    _id: { $ne: record._id },
    recordedAt: { $lte: record.recordedAt },
  })
    .sort({ recordedAt: -1, createdAt: -1 })
    .lean();
  return serialize(record, previous);
}

export async function createWeight(userId: string, input: CreateWeightInput) {
  const record = await recordWeight(userId, input);
  return getWeight(userId, record.id);
}

export async function updateWeight(userId: string, id: string, input: UpdateWeightInput) {
  const record = await ownedRecord(userId, id);
  record.set({ ...input, ...(input.weightKg != null ? { weightKg: round(input.weightKg, 2) } : {}) });
  await record.save();
  await syncUserWeights(userId);
  return getWeight(userId, id);
}

export async function deleteWeight(userId: string, id: string) {
  const record = await ownedRecord(userId, id);
  await record.deleteOne();
  await syncUserWeights(userId);
}

const RANGE_DAYS: Record<Exclude<WeightRange, 'all' | 'custom'>, number> = { '7d': 7, '30d': 30, '3m': 90, '6m': 182, '1y': 365 };

function rangeBounds(q: WeightStatsQuery): { from: Date | null; to: Date } {
  const now = new Date();
  if (q.range === 'custom') {
    return { from: startOfDay(q.from!, q.tzOffset), to: addDays(startOfDay(q.to!, q.tzOffset), 1) };
  }
  if (q.range === 'all') return { from: null, to: addDays(startOfDay(now, q.tzOffset), 1) };
  const todayStart = startOfDay(now, q.tzOffset);
  return { from: addDays(todayStart, -(RANGE_DAYS[q.range] - 1)), to: addDays(todayStart, 1) };
}

/** Change per week between two records, or null when they are less than a day apart. */
function weeklyRate(first?: RecordLike, last?: RecordLike): number | null {
  if (!first || !last) return null;
  const days = (last.recordedAt.getTime() - first.recordedAt.getTime()) / 86_400_000;
  if (days < 1) return null;
  return round(((last.weightKg - first.weightKg) / days) * 7, 2);
}

/** Chart points for the selected range plus the summary figures the Progress screen shows. */
export async function weightStats(userId: string, q: WeightStatsQuery) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User');
  const { from, to } = rangeBounds(q);

  const [points, firstEver, latestEver, totalEntries] = await Promise.all([
    WeightRecord.find({ user: userId, recordedAt: { ...(from ? { $gte: from } : {}), $lt: to } })
      .sort({ recordedAt: 1, createdAt: 1 })
      .select('weightKg recordedAt')
      .lean(),
    WeightRecord.findOne({ user: userId }).sort({ recordedAt: 1, createdAt: 1 }).lean(),
    WeightRecord.findOne({ user: userId }).sort({ recordedAt: -1, createdAt: -1 }).lean(),
    WeightRecord.countDocuments({ user: userId }),
  ]);

  const current = user.currentWeightKg ?? null;
  const starting = user.startingWeightKg ?? firstEver?.weightKg ?? null;
  const target = user.targetWeightKg ?? null;
  const bmi = calculateBmi(current, user.heightCm);

  const values = points.map((p) => p.weightKg);
  const first = points[0];
  const last = points[points.length - 1];
  const rangeChange = first && last && points.length > 1 ? round(last.weightKg - first.weightKg, 2) : null;

  return {
    range: q.range,
    from: from ?? first?.recordedAt ?? null,
    to,
    unit: user.preferences?.unit ?? 'kg',
    points: points.map((p) => ({ id: p._id.toString(), date: p.recordedAt, weightKg: p.weightKg })),
    summary: {
      currentKg: current,
      startingKg: starting,
      targetKg: target,
      // Negative = lost weight since starting, positive = gained.
      totalChangeKg: current != null && starting != null ? round(current - starting, 2) : null,
      totalChangePercent: current != null && starting ? round(((current - starting) / starting) * 100, 1) : null,
      // Positive = still above target (needs to lose), negative = below target (needs to gain).
      toGoKg: current != null && target != null ? round(current - target, 2) : null,
      progressPercent: progressTowards(starting, current, target),
      avgWeeklyChangeKg: weeklyRate(firstEver ?? undefined, latestEver ?? undefined),
      bmi,
      bmiCategory: bmiCategory(bmi),
      totalEntries,
    },
    rangeStats: {
      entries: points.length,
      changeKg: rangeChange,
      changePercent: rangeChange != null && first ? round((rangeChange / first.weightKg) * 100, 1) : null,
      minKg: values.length ? Math.min(...values) : null,
      maxKg: values.length ? Math.max(...values) : null,
      averageKg: values.length ? round(values.reduce((a, b) => a + b, 0) / values.length, 2) : null,
      avgWeeklyChangeKg: weeklyRate(first, last),
    },
  };
}

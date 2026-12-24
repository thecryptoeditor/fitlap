import { Types } from 'mongoose';
import { Exercise, FitnessGoal, PersonalRecord, User, WorkoutSession } from '../../models';
import { GOAL_TYPES } from '../../models/enums';
import { ApiError } from '../../utils/ApiError';
import { addDays, localDateKey, progressTowards, round, startOfDay, startOfWeek } from '../../utils/fitness';
import { GOAL_LIMITS, type CreateGoalInput, type UpdateGoalInput } from './goal.schemas';

type GoalType = (typeof GOAL_TYPES)[number];
type GoalDoc = InstanceType<typeof FitnessGoal>;

/** Weekly/daily goals repeat every period and never complete; the others complete once reached. */
const RECURRING: GoalType[] = ['weekly_workouts', 'daily_activity'];
const EXERCISE_TYPES: GoalType[] = ['exercise_strength', 'exercise_reps'];
const RECORD_FOR: Partial<Record<GoalType, 'max_weight' | 'max_reps'>> = { exercise_strength: 'max_weight', exercise_reps: 'max_reps' };

const DEFAULT_TITLE: Record<GoalType, string> = {
  target_weight: 'Reach my target weight',
  weekly_workouts: 'Weekly workouts',
  daily_activity: 'Daily active minutes',
  exercise_strength: 'Strength goal',
  exercise_reps: 'Rep goal',
};

async function bestRecord(userId: Types.ObjectId, exercise: Types.ObjectId, type: 'max_weight' | 'max_reps') {
  const best = await PersonalRecord.findOne({ user: userId, exercise, type }).sort({ value: -1 }).select('value').lean();
  return best?.value ?? null;
}

/** Mirrors singleton goals into the profile fields the dashboard already uses. */
async function syncProfile(userId: Types.ObjectId, type: GoalType, targetValue: number) {
  const field = { target_weight: 'targetWeightKg', weekly_workouts: 'preferences.weeklyWorkoutGoal', daily_activity: 'preferences.dailyActivityGoalMinutes' }[type as string];
  if (field) await User.updateOne({ _id: userId }, { $set: { [field]: targetValue } });
}

/** Only one active goal per type (per exercise for exercise goals): older ones are set aside. */
async function abandonOthers(goal: GoalDoc) {
  await FitnessGoal.updateMany(
    { user: goal.user, _id: { $ne: goal._id }, type: goal.type, status: 'active', ...(goal.exercise ? { exercise: goal.exercise } : {}) },
    { $set: { status: 'abandoned' } },
  );
}

interface Context {
  user: { currentWeightKg?: number | null; startingWeightKg?: number | null };
  weekStart: Date;
  todayStart: Date;
  sessions: { startedAt: Date; durationSeconds?: number | null }[];
  tzOffset: number;
}

async function loadContext(userId: Types.ObjectId, tzOffset: number): Promise<Context> {
  const now = new Date();
  const weekStart = startOfWeek(now, tzOffset);
  const [user, sessions] = await Promise.all([
    User.findById(userId).select('currentWeightKg startingWeightKg').lean(),
    // Enough history for the last 8 weeks of weekly goals.
    WorkoutSession.find({ user: userId, status: 'completed', startedAt: { $gte: addDays(weekStart, -49) } })
      .select('startedAt durationSeconds')
      .lean(),
  ]);
  if (!user) throw ApiError.notFound('User');
  return { user, weekStart, todayStart: startOfDay(now, tzOffset), sessions, tzOffset };
}

function between(ctx: Context, from: Date, to: Date) {
  return ctx.sessions.filter((s) => s.startedAt >= from && s.startedAt < to);
}

/** Progress of one goal now, plus recent periods for recurring goals (achievement history). */
async function evaluate(goal: GoalDoc, ctx: Context) {
  const type = goal.type as GoalType;
  const target = goal.targetValue;
  let current: number | null = null;
  let percent: number | null = null;
  let history: { label: string; start: string; value: number; achieved: boolean }[] | undefined;

  if (type === 'target_weight') {
    current = ctx.user.currentWeightKg ?? null;
    const start = goal.startValue ?? ctx.user.startingWeightKg ?? null;
    percent = progressTowards(start, current, target);
  } else if (type === 'weekly_workouts') {
    current = between(ctx, ctx.weekStart, addDays(ctx.weekStart, 7)).length;
    history = Array.from({ length: 8 }, (_, i) => {
      const from = addDays(ctx.weekStart, -7 * (7 - i));
      const value = between(ctx, from, addDays(from, 7)).length;
      return { label: localDateKey(from, ctx.tzOffset).slice(5), start: localDateKey(from, ctx.tzOffset), value, achieved: value >= target };
    });
  } else if (type === 'daily_activity') {
    const minutes = (from: Date) => Math.round(between(ctx, from, addDays(from, 1)).reduce((n, s) => n + (s.durationSeconds ?? 0), 0) / 60);
    current = minutes(ctx.todayStart);
    history = Array.from({ length: 7 }, (_, i) => {
      const from = addDays(ctx.todayStart, -(6 - i));
      const value = minutes(from);
      return { label: localDateKey(from, ctx.tzOffset).slice(5), start: localDateKey(from, ctx.tzOffset), value, achieved: value >= target };
    });
  } else if (goal.exercise) {
    current = await bestRecord(goal.user, goal.exercise, RECORD_FOR[type]!);
    const start = goal.startValue;
    if (current != null) {
      percent = start != null && start < target ? ((current - start) / (target - start)) * 100 : (current / target) * 100;
    } else percent = 0;
  }

  if (percent == null && current != null) percent = (current / target) * 100;
  percent = percent == null ? null : Math.max(0, Math.min(100, Math.round(percent)));
  return { currentValue: current, progressPercent: percent, achieved: percent != null && percent >= 100, ...(history ? { history } : {}) };
}

async function serialize(goal: GoalDoc, ctx: Context, exerciseNames: Map<string, string>) {
  const progress = await evaluate(goal, ctx);
  // One-off goals complete themselves the moment they are reached.
  if (goal.status === 'active' && progress.achieved && !RECURRING.includes(goal.type as GoalType)) {
    goal.status = 'completed';
    goal.completedAt = new Date();
    await goal.save();
  }
  return {
    id: goal.id as string,
    type: goal.type,
    title: goal.title,
    exerciseId: goal.exercise?.toString() ?? null,
    exerciseName: goal.exercise ? (exerciseNames.get(goal.exercise.toString()) ?? null) : null,
    startValue: goal.startValue ?? null,
    targetValue: goal.targetValue,
    unit: goal.unit,
    deadline: goal.deadline ?? null,
    status: goal.status,
    completedAt: goal.completedAt ?? null,
    recurring: RECURRING.includes(goal.type as GoalType),
    createdAt: goal.get('createdAt') as Date,
    ...progress,
  };
}

async function namesFor(goals: GoalDoc[]) {
  const ids = goals.map((g) => g.exercise).filter(Boolean) as Types.ObjectId[];
  if (!ids.length) return new Map<string, string>();
  const ex = await Exercise.find({ _id: { $in: ids } }).select('name').lean();
  return new Map(ex.map((e) => [e._id.toString(), e.name]));
}

export async function listGoals(userIdStr: string, status: string, tzOffset: number) {
  const userId = new Types.ObjectId(userIdStr);
  const filter: Record<string, unknown> = { user: userId };
  if (status !== 'all') filter.status = status;
  const goals = await FitnessGoal.find(filter).sort({ createdAt: -1 });
  const [ctx, names] = await Promise.all([loadContext(userId, tzOffset), namesFor(goals)]);
  const out = [];
  for (const g of goals) out.push(await serialize(g, ctx, names));
  // Active first, then most recently completed / set aside.
  const rank = { active: 0, completed: 1, abandoned: 2 } as Record<string, number>;
  return out.sort((a, b) => rank[a.status] - rank[b.status] || (b.completedAt ?? b.createdAt).getTime() - (a.completedAt ?? a.createdAt).getTime());
}

async function ownedGoal(userId: string, id: string) {
  const goal = await FitnessGoal.findOne({ _id: id, user: userId });
  if (!goal) throw ApiError.notFound('Goal');
  return goal;
}

async function one(userId: string, goal: GoalDoc, tzOffset: number) {
  const [ctx, names] = await Promise.all([loadContext(new Types.ObjectId(userId), tzOffset), namesFor([goal])]);
  return serialize(goal, ctx, names);
}

export async function getGoal(userId: string, id: string, tzOffset: number) {
  return one(userId, await ownedGoal(userId, id), tzOffset);
}

export async function createGoal(userIdStr: string, input: CreateGoalInput, tzOffset: number) {
  const userId = new Types.ObjectId(userIdStr);
  const user = await User.findById(userId).select('currentWeightKg startingWeightKg').lean();
  if (!user) throw ApiError.notFound('User');

  let startValue: number | null = null;
  let exerciseName: string | null = null;
  if (EXERCISE_TYPES.includes(input.type)) {
    const ex = await Exercise.findOne({ _id: input.exercise, $or: [{ createdBy: null }, { createdBy: userId }] }).select('name').lean();
    if (!ex) throw ApiError.notFound('Exercise');
    exerciseName = ex.name;
    startValue = await bestRecord(userId, ex._id, RECORD_FOR[input.type]!);
  } else if (input.type === 'target_weight') {
    startValue = user.currentWeightKg ?? null;
  }

  const limit = GOAL_LIMITS[input.type];
  const title =
    input.title ??
    (exerciseName ? `${exerciseName}: ${round(input.targetValue, 1)} ${limit.unit}` : DEFAULT_TITLE[input.type]);
  const goal = await FitnessGoal.create({
    user: userId,
    type: input.type,
    title,
    exercise: input.exercise ?? null,
    startValue,
    targetValue: input.targetValue,
    unit: limit.unit,
    deadline: input.deadline ?? null,
  });
  await abandonOthers(goal);
  await syncProfile(userId, input.type, input.targetValue);
  return one(userIdStr, goal, tzOffset);
}

export async function updateGoal(userId: string, id: string, input: UpdateGoalInput, tzOffset: number) {
  const goal = await ownedGoal(userId, id);
  if (input.targetValue != null) {
    const limit = GOAL_LIMITS[goal.type as GoalType];
    if (input.targetValue < limit.min || input.targetValue > limit.max) {
      throw new ApiError(422, 'VALIDATION_ERROR', `targetValue: Target must be between ${limit.min} and ${limit.max} ${limit.unit}`);
    }
  }
  goal.set(input);
  if (input.status) goal.completedAt = input.status === 'completed' ? (goal.completedAt ?? new Date()) : null;
  await goal.save();
  if (goal.status === 'active') {
    await abandonOthers(goal);
    await syncProfile(goal.user, goal.type as GoalType, goal.targetValue);
  }
  return one(userId, goal, tzOffset);
}

export async function deleteGoal(userId: string, id: string) {
  const goal = await ownedGoal(userId, id);
  await goal.deleteOne();
}

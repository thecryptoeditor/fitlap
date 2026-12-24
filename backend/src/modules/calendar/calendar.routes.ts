import { Router, type Request, type Response } from 'express';
import { Types } from 'mongoose';
import { z } from 'zod';
import { authenticate, currentUserId } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { User, WorkoutSession } from '../../models';
import { addDays, localDateKey, startOfDay, startOfMonth, startOfWeek } from '../../utils/fitness';
import { sendSuccess } from '../../utils/response';
import { tzOffsetQuery } from '../common/schemas';

export const calendarRouter = Router();
calendarRouter.use(authenticate);

const calendarQuery = tzOffsetQuery.extend({
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'month must look like 2026-03')
    .optional(),
});

/**
 * GET /calendar?month=YYYY-MM&tzOffset
 * Workouts per local day of the month, plus workout/rest-day counts and per-week frequency.
 */
calendarRouter.get('/', validate({ query: calendarQuery }), async (req: Request, res: Response) => {
  const userId = new Types.ObjectId(currentUserId(req));
  const { month, tzOffset } = req.query as unknown as { month?: string; tzOffset: number };
  const now = new Date();

  // First instant of the requested local month (noon on the 1st avoids timezone edge cases).
  const anchor = month ? new Date(`${month}-01T12:00:00Z`) : now;
  const from = startOfMonth(anchor, tzOffset);
  const to = startOfMonth(addDays(from, 32), tzOffset);
  const key = localDateKey(from, tzOffset).slice(0, 7);

  const [sessions, user] = await Promise.all([
    WorkoutSession.find({ user: userId, status: 'completed', startedAt: { $gte: from, $lt: to } })
      .sort({ startedAt: 1 })
      .select('name startedAt durationSeconds totalSets totalVolumeKg exercises.category')
      .lean(),
    User.findById(userId).select('preferences.weeklyWorkoutGoal').lean(),
  ]);

  const days = new Map<string, { date: string; workouts: { id: string; name: string; startedAt: Date; durationSeconds: number; totalSets: number; totalVolumeKg: number; categories: string[] }[] }>();
  for (const s of sessions) {
    const d = localDateKey(s.startedAt, tzOffset);
    const day = days.get(d) ?? { date: d, workouts: [] };
    day.workouts.push({
      id: s._id.toString(),
      name: s.name,
      startedAt: s.startedAt,
      durationSeconds: s.durationSeconds ?? 0,
      totalSets: s.totalSets ?? 0,
      totalVolumeKg: s.totalVolumeKg ?? 0,
      categories: [...new Set(s.exercises.map((e) => e.category))],
    });
    days.set(d, day);
  }

  // Rest days only count days that have already happened.
  const todayStart = startOfDay(now, tzOffset);
  const elapsedEnd = to < addDays(todayStart, 1) ? to : addDays(todayStart, 1);
  const elapsedDays = elapsedEnd > from ? Math.round((elapsedEnd.getTime() - from.getTime()) / 86_400_000) : 0;

  // Weeks (Mon–Sun) that overlap the month, with workouts in each.
  const weeks: { weekStart: string; workouts: number }[] = [];
  for (let w = startOfWeek(from, tzOffset); w < to; w = addDays(w, 7)) {
    const end = addDays(w, 7);
    weeks.push({ weekStart: localDateKey(w, tzOffset), workouts: sessions.filter((s) => s.startedAt >= w && s.startedAt < end).length });
  }

  sendSuccess(res, {
    month: key,
    days: [...days.values()],
    summary: {
      workouts: sessions.length,
      workoutDays: days.size,
      restDays: Math.max(0, elapsedDays - [...days.keys()].filter((d) => d <= localDateKey(now, tzOffset)).length),
      durationSeconds: sessions.reduce((n, s) => n + (s.durationSeconds ?? 0), 0),
      weeklyGoal: user?.preferences?.weeklyWorkoutGoal ?? 3,
    },
    weeks,
  });
});

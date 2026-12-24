import type {
  AnalyticsRange,
  AuthResponse,
  CalendarMonth,
  ExerciseProgress,
  Goal,
  GoalInput,
  GoalStatus,
  GoalUpdate,
  PerformedExercise,
  PersonalRecord,
  RecordsOverview,
  WeightAnalytics,
  WorkoutAnalytics,
  CategoryCount,
  Dashboard,
  Exercise,
  ExerciseFilters,
  ExerciseSummary,
  Favourite,
  Paginated,
  ProfileUpdate,
  SessionSummary,
  StartSessionInput,
  UpdateSessionInput,
  User,
  WeightInput,
  WeightRange,
  WeightRecord,
  WeightStats,
  Workout,
  WorkoutInput,
  WorkoutSession,
} from '../../types/api';
import { http } from './client';

/** One module per backend resource. Screens use these through React Query hooks (src/hooks). */

export const authApi = {
  register: (body: { name: string; email: string; password: string }) => http.post<AuthResponse>('/auth/register', body, { auth: false }),
  login: (body: { email: string; password: string }) => http.post<AuthResponse>('/auth/login', body, { auth: false }),
  logout: (refreshToken: string) => http.post<{ loggedOut: boolean }>('/auth/logout', { refreshToken }, { auth: false }),
  forgotPassword: (email: string) =>
    http.post<{ message: string; devResetCode?: string }>('/auth/forgot-password', { email }, { auth: false }),
  resetPassword: (body: { email: string; code: string; newPassword: string }) =>
    http.post<{ message: string }>('/auth/reset-password', body, { auth: false }),
  changePassword: (body: { currentPassword: string; newPassword: string }) => http.post<{ message: string }>('/auth/change-password', body),
};

export const userApi = {
  me: () => http.get<User>('/users/me'),
  update: (body: ProfileUpdate) => http.patch<User>('/users/me', body),
  uploadAvatar: (file: { uri: string; mimeType?: string | null; fileName?: string | null }) => {
    const form = new FormData();
    const type = file.mimeType ?? 'image/jpeg';
    // React Native's FormData accepts { uri, name, type } file descriptors.
    form.append('avatar', { uri: file.uri, name: file.fileName ?? `avatar.${type.split('/')[1] ?? 'jpg'}`, type } as unknown as Blob);
    return http.upload<User>('/users/me/avatar', form);
  },
  removeAvatar: () => http.delete<User>('/users/me/avatar'),
  deleteAccount: (password: string) => http.delete<{ deleted: boolean }>('/users/me', { password }),
};

export const exerciseApi = {
  list: (filters: ExerciseFilters, page = 1, limit = 30): Promise<Paginated<ExerciseSummary>> =>
    http.getPage<ExerciseSummary>('/exercises', { ...filters, favourites: filters.favourites ? 'true' : undefined, page, limit }),
  categories: () => http.get<CategoryCount[]>('/exercises/categories'),
  get: (id: string) => http.get<Exercise>(`/exercises/${id}`),
};

export const favouriteApi = {
  list: () => http.get<Favourite[]>('/favourites'),
  add: (exerciseId: string) => http.post<{ exerciseId: string; isFavourite: boolean }>('/favourites', { exerciseId }),
  remove: (exerciseId: string) => http.delete<{ exerciseId: string; isFavourite: boolean }>(`/favourites/${exerciseId}`),
};

export const dashboardApi = {
  get: () => http.get<Dashboard>('/dashboard', { tzOffset: new Date().getTimezoneOffset() }),
};

const tz = () => new Date().getTimezoneOffset();

export const weightApi = {
  list: (page = 1, limit = 30) => http.getPage<WeightRecord>('/weights', { page, limit }),
  stats: (range: WeightRange, custom?: { from: Date; to: Date }) =>
    http.get<WeightStats>('/weights/stats', { range, tzOffset: tz(), from: custom?.from.toISOString(), to: custom?.to.toISOString() }),
  get: (id: string) => http.get<WeightRecord>(`/weights/${id}`),
  create: (body: WeightInput) => http.post<WeightRecord>('/weights', body),
  update: (id: string, body: Partial<WeightInput>) => http.patch<WeightRecord>(`/weights/${id}`, body),
  remove: (id: string) => http.delete<{ deleted: boolean }>(`/weights/${id}`),
};

export const workoutApi = {
  list: (template?: boolean) => http.getPage<Workout>('/workouts', { template: template === undefined ? undefined : String(template), limit: 100 }),
  get: (id: string) => http.get<Workout>(`/workouts/${id}`),
  create: (body: WorkoutInput) => http.post<Workout>('/workouts', body),
  update: (id: string, body: Partial<WorkoutInput>) => http.patch<Workout>(`/workouts/${id}`, body),
  remove: (id: string) => http.delete<{ deleted: boolean }>(`/workouts/${id}`),
  duplicate: (id: string) => http.post<Workout>(`/workouts/${id}/duplicate`, {}),
};

export const sessionApi = {
  history: (page = 1, limit = 20) => http.getPage<SessionSummary>('/sessions', { page, limit, status: 'completed' }),
  active: () => http.get<WorkoutSession | null>('/sessions/active'),
  get: (id: string) => http.get<WorkoutSession>(`/sessions/${id}`),
  start: (body: StartSessionInput) => http.post<WorkoutSession>('/sessions', body),
  update: (id: string, body: UpdateSessionInput) => http.patch<WorkoutSession>(`/sessions/${id}`, body),
  complete: (id: string, body: { durationSeconds?: number; notes?: string } = {}) =>
    http.post<{ session: WorkoutSession; newRecords: WorkoutSession['records'] }>(`/sessions/${id}/complete`, body),
  repeat: (id: string) => http.post<WorkoutSession>(`/sessions/${id}/repeat`, {}),
  saveAsTemplate: (id: string, name?: string) => http.post<{ id: string; name: string }>(`/sessions/${id}/template`, name ? { name } : {}),
  remove: (id: string) => http.delete<{ deleted: boolean }>(`/sessions/${id}`),
};

export const analyticsApi = {
  workouts: (range: AnalyticsRange) => http.get<WorkoutAnalytics>('/analytics/workouts', { range, tzOffset: tz() }),
  exercises: () => http.get<PerformedExercise[]>('/analytics/exercises'),
  exercise: (id: string, range: AnalyticsRange) => http.get<ExerciseProgress>(`/analytics/exercises/${id}`, { range, tzOffset: tz() }),
  weight: () => http.get<WeightAnalytics>('/analytics/weight', { tzOffset: tz() }),
};

export const recordApi = {
  overview: () => http.get<RecordsOverview>('/records', { tzOffset: tz() }),
  history: (page = 1, limit = 30, exercise?: string) => http.getPage<PersonalRecord>('/records/history', { page, limit, exercise }),
};

export const goalApi = {
  list: (status: GoalStatus | 'all' = 'all') => http.get<Goal[]>('/goals', { status, tzOffset: tz() }),
  get: (id: string) => http.get<Goal>(`/goals/${id}`, { tzOffset: tz() }),
  create: (body: GoalInput) => http.post<Goal>(`/goals?tzOffset=${tz()}`, body),
  update: (id: string, body: GoalUpdate) => http.patch<Goal>(`/goals/${id}?tzOffset=${tz()}`, body),
  remove: (id: string) => http.delete<{ deleted: boolean }>(`/goals/${id}`),
};

export const calendarApi = {
  month: (month: string) => http.get<CalendarMonth>('/calendar', { month, tzOffset: tz() }),
};

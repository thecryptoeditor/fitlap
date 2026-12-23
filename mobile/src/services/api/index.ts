import type {
  AuthResponse,
  CategoryCount,
  Dashboard,
  Exercise,
  ExerciseFilters,
  ExerciseSummary,
  Favourite,
  Paginated,
  ProfileUpdate,
  User,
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

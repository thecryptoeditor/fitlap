import request from 'supertest';
import { createApp } from '../src/app';

export const app = createApp();
export const api = () => request(app);

let counter = 0;
export async function registerUser(overrides: Partial<{ name: string; email: string; password: string }> = {}) {
  counter += 1;
  const body = { name: 'Test User', email: `user${counter}@example.com`, password: 'Passw0rd!', ...overrides };
  const res = await api().post('/api/v1/auth/register').send(body);
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { ...res.body.data, password: body.password, email: body.email } as {
    user: { id: string; email: string };
    accessToken: string;
    refreshToken: string;
    password: string;
    email: string;
  };
}

export const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

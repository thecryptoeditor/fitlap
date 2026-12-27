import { describe, expect, it } from '@jest/globals';

process.env.EXPO_PUBLIC_API_URL = 'http://192.168.1.35:4000/api/v1';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { env, mediaUrl } = require('../src/config/env') as typeof import('../src/config/env');

describe('mediaUrl', () => {
  it('serves uploads from the same host as the API', () => {
    expect(env.apiOrigin).toBe('http://192.168.1.35:4000');
    expect(mediaUrl('/uploads/avatars/a.jpg')).toBe('http://192.168.1.35:4000/uploads/avatars/a.jpg');
  });

  it('leaves full URLs and empty values alone', () => {
    expect(mediaUrl('https://cdn.example.com/a.jpg')).toBe('https://cdn.example.com/a.jpg');
    expect(mediaUrl(null)).toBeNull();
  });
});

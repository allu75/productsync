import { describe, expect, it } from 'vitest';
import {
  createSessionToken,
  getSessionCookieOptions,
  hashSessionToken,
  SESSION_DURATION_MS,
} from './session-token.js';

describe('session tokens', () => {
  it('creates opaque, unique tokens and stores only their hashes', () => {
    const first = createSessionToken();
    const second = createSessionToken();

    expect(first.token).not.toBe(second.token);
    expect(first.sessionId).not.toBe(second.sessionId);
    expect(first.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(first.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(first.tokenHash).not.toBe(first.token);
  });

  it('hashes the same token deterministically', () => {
    expect(hashSessionToken('test-session-token')).toBe(
      hashSessionToken('test-session-token'),
    );
  });

  it('uses restrictive cookie defaults', () => {
    expect(getSessionCookieOptions(true)).toEqual({
      httpOnly: true,
      sameSite: 'strict',
      secure: true,
      path: '/',
      maxAge: SESSION_DURATION_MS,
    });
  });
});

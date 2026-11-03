import { describe, expect, it, vi } from 'vitest';
import {
  AuthenticationError,
  getCurrentSession,
  login,
  logout,
} from './auth-client.js';

const admin = {
  userId: 'admin-1',
  email: 'admin@example.com',
  role: 'admin',
} as const;

describe('authentication client', () => {
  it('returns the validated current session', async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify({ user: admin })));
    await expect(getCurrentSession(request)).resolves.toEqual(admin);
    expect(request).toHaveBeenCalledWith('/api/auth/session', {
      credentials: 'include',
    });
  });

  it('returns null when no active session exists', async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status: 401 }));
    await expect(getCurrentSession(request)).resolves.toBeNull();
  });

  it('logs in through the cookie-authenticated endpoint', async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify({ user: admin })));
    await expect(login('admin@example.com', 'secret', request)).resolves.toEqual(
      admin,
    );
    expect(request).toHaveBeenCalledWith('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@example.com', password: 'secret' }),
    });
  });

  it('classifies invalid credentials without server details', async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status: 401 }));
    await expect(login('admin@example.com', 'wrong', request)).rejects.toEqual(
      new AuthenticationError('INVALID_CREDENTIALS'),
    );
  });

  it('rejects an unexpected user response', async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(JSON.stringify({ user: { role: 'superadmin' } })),
      );
    await expect(getCurrentSession(request)).rejects.toEqual(
      new AuthenticationError('INVALID_RESPONSE'),
    );
  });

  it('logs out through the cookie-authenticated endpoint', async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status: 204 }));
    await expect(logout(request)).resolves.toBeUndefined();
    expect(request).toHaveBeenCalledWith('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
  });
});

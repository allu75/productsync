import { describe, expect, it, vi } from 'vitest';
import { listUsers, UsersRequestError } from './users-client.js';

const user = {
  userId: 'user-1',
  email: 'operator@example.com',
  role: 'operator',
  active: true,
  createdAt: '2026-11-03T18:00:00.000Z',
  updatedAt: '2026-11-03T18:00:00.000Z',
} as const;

describe('users client', () => {
  it('returns a validated user list', async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify({ users: [user] })));
    await expect(listUsers(request)).resolves.toEqual([user]);
    expect(request).toHaveBeenCalledWith('/api/admin/users', {
      credentials: 'include',
    });
  });

  it.each([401, 403])('classifies status %s as forbidden', async (status) => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status }));
    await expect(listUsers(request)).rejects.toEqual(
      new UsersRequestError('FORBIDDEN'),
    );
  });

  it('rejects an unexpected user shape', async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(JSON.stringify({ users: [{ passwordHash: 'secret' }] })),
      );
    await expect(listUsers(request)).rejects.toEqual(
      new UsersRequestError('INVALID_RESPONSE'),
    );
  });

  it('classifies other request failures', async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status: 500 }));
    await expect(listUsers(request)).rejects.toEqual(
      new UsersRequestError('REQUEST_FAILED'),
    );
  });
});

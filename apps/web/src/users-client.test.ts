import { describe, expect, it, vi } from 'vitest';
import {
  createUser,
  deactivateUser,
  listUsers,
  UsersRequestError,
} from './users-client.js';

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

  it('creates and validates a managed user', async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(JSON.stringify({ user }), { status: 201 }),
      );
    await expect(
      createUser(
        {
          email: 'operator@example.com',
          password: 'long-password',
          role: 'operator',
        },
        request,
      ),
    ).resolves.toEqual(user);
    expect(request).toHaveBeenCalledWith('/api/admin/users', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'operator@example.com',
        password: 'long-password',
        role: 'operator',
      }),
    });
  });

  it.each([
    [409, 'USER_ALREADY_EXISTS'],
    [422, 'INVALID_INPUT'],
  ] as const)('classifies create status %s', async (status, code) => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status }));
    await expect(
      createUser(
        { email: 'operator@example.com', password: 'long-password', role: 'operator' },
        request,
      ),
    ).rejects.toEqual(new UsersRequestError(code));
  });

  it('deactivates and validates a managed user', async () => {
    const inactiveUser = { ...user, active: false };
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify({ user: inactiveUser })));
    await expect(deactivateUser('user/1', request)).resolves.toEqual(
      inactiveUser,
    );
    expect(request).toHaveBeenCalledWith('/api/admin/users/user%2F1/status', {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: false }),
    });
  });
});

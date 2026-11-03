import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import type { AuthenticationHttpDependencies } from './auth-http.js';
import type { AuthenticatedUser } from './auth-service.js';
import { SESSION_COOKIE_NAME } from './session-token.js';
import {
  ManagedUserNotFoundError,
  UserAdministrationForbiddenError,
} from './user-administration.js';
import type { UserAdministrationHttpDependencies } from './user-administration-http.js';
import { UserPersistenceConflictError } from './user-repository.js';

const servers: Server[] = [];
const validToken = 'b'.repeat(43);
const managedUser = {
  userId: 'operator-1',
  email: 'operator@example.com',
  role: 'operator' as const,
  active: true,
  createdAt: '2026-11-03T10:00:00.000Z',
  updatedAt: '2026-11-03T10:00:00.000Z',
};

afterEach(async () => {
  await Promise.all(
    servers
      .splice(0)
      .map(
        (server) =>
          new Promise<void>((resolve, reject) =>
            server.close((error) => (error ? reject(error) : resolve())),
          ),
      ),
  );
});

async function startApi(options: {
  actor?: AuthenticatedUser;
  dependencies?: Partial<UserAdministrationHttpDependencies>;
}) {
  const authenticationApi: AuthenticationHttpDependencies = {
    login: vi.fn(),
    authenticate: vi.fn().mockResolvedValue(options.actor ?? null),
    logout: vi.fn(),
    secureCookies: false,
  };
  const dependencies: UserAdministrationHttpDependencies = {
    listUsers: vi.fn().mockResolvedValue([managedUser]),
    createUser: vi.fn().mockResolvedValue(managedUser),
    deactivateUser: vi.fn().mockResolvedValue({
      ...managedUser,
      active: false,
    }),
    ...options.dependencies,
  };
  const server = createApp({
    authenticationApi,
    userAdministration: dependencies,
  }).listen(0, '127.0.0.1');
  servers.push(server);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const { port } = server.address() as AddressInfo;
  return { baseUrl: `http://127.0.0.1:${port}`, dependencies };
}

function cookieHeaders() {
  return { Cookie: `${SESSION_COOKIE_NAME}=${validToken}` };
}

const admin: AuthenticatedUser = {
  userId: 'admin-1',
  email: 'admin@example.com',
  role: 'admin',
};

describe('user administration HTTP API', () => {
  it('returns users to an administrator without password hashes', async () => {
    const { baseUrl } = await startApi({ actor: admin });
    const response = await fetch(`${baseUrl}/api/admin/users`, {
      headers: cookieHeaders(),
    });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toEqual({ users: [managedUser] });
    expect(JSON.stringify(body)).not.toContain('password');
  });

  it('rejects an unauthenticated request', async () => {
    const { baseUrl, dependencies } = await startApi({});
    const response = await fetch(`${baseUrl}/api/admin/users`);

    expect(response.status).toBe(401);
    expect(dependencies.listUsers).not.toHaveBeenCalled();
  });

  it('rejects an operator', async () => {
    const { baseUrl, dependencies } = await startApi({
      actor: {
        userId: 'operator-1',
        email: 'operator@example.com',
        role: 'operator',
      },
    });
    const response = await fetch(`${baseUrl}/api/admin/users`, {
      headers: cookieHeaders(),
    });

    expect(response.status).toBe(403);
    expect(dependencies.listUsers).not.toHaveBeenCalled();
  });

  it('creates a validated user as the authenticated administrator', async () => {
    const { baseUrl, dependencies } = await startApi({ actor: admin });
    const response = await fetch(`${baseUrl}/api/admin/users`, {
      method: 'POST',
      headers: { ...cookieHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: ' Operator@Example.com ',
        password: 'a-secure-test-password',
        role: 'operator',
      }),
    });

    expect(response.status).toBe(201);
    expect(dependencies.createUser).toHaveBeenCalledWith(admin, {
      email: 'operator@example.com',
      password: 'a-secure-test-password',
      role: 'operator',
    });
  });

  it('rejects weak passwords and unknown roles', async () => {
    const { baseUrl, dependencies } = await startApi({ actor: admin });
    const response = await fetch(`${baseUrl}/api/admin/users`, {
      method: 'POST',
      headers: { ...cookieHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'operator@example.com',
        password: 'short',
        role: 'owner',
      }),
    });

    expect(response.status).toBe(422);
    expect(dependencies.createUser).not.toHaveBeenCalled();
  });

  it('returns a stable conflict for a duplicate email', async () => {
    const { baseUrl } = await startApi({
      actor: admin,
      dependencies: {
        createUser: vi
          .fn()
          .mockRejectedValue(new UserPersistenceConflictError('duplicate')),
      },
    });
    const response = await fetch(`${baseUrl}/api/admin/users`, {
      method: 'POST',
      headers: { ...cookieHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'operator@example.com',
        password: 'a-secure-test-password',
        role: 'operator',
      }),
    });

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      code: 'USER_ALREADY_EXISTS',
    });
  });

  it('deactivates a user through the explicit status command', async () => {
    const { baseUrl, dependencies } = await startApi({ actor: admin });
    const response = await fetch(
      `${baseUrl}/api/admin/users/operator-1/status`,
      {
        method: 'PATCH',
        headers: { ...cookieHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: false }),
      },
    );

    expect(response.status).toBe(200);
    expect(dependencies.deactivateUser).toHaveBeenCalledWith(
      admin,
      'operator-1',
    );
  });

  it('maps missing users and forbidden self-deactivation safely', async () => {
    const missing = await startApi({
      actor: admin,
      dependencies: {
        deactivateUser: vi
          .fn()
          .mockRejectedValue(new ManagedUserNotFoundError()),
      },
    });
    const forbidden = await startApi({
      actor: admin,
      dependencies: {
        deactivateUser: vi
          .fn()
          .mockRejectedValue(new UserAdministrationForbiddenError()),
      },
    });
    const request = (baseUrl: string) =>
      fetch(`${baseUrl}/api/admin/users/target/status`, {
        method: 'PATCH',
        headers: { ...cookieHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: false }),
      });

    expect((await request(missing.baseUrl)).status).toBe(404);
    expect((await request(forbidden.baseUrl)).status).toBe(403);
  });
});

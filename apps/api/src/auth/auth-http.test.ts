import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import {
  type AuthenticationHttpDependencies,
  readSessionToken,
} from './auth-http.js';
import { InvalidCredentialsError } from './auth-service.js';
import { SESSION_COOKIE_NAME } from './session-token.js';

const servers: Server[] = [];
const validToken = 'a'.repeat(43);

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

async function startApi(
  overrides: Partial<AuthenticationHttpDependencies> = {},
) {
  const dependencies: AuthenticationHttpDependencies = {
    login: vi.fn().mockResolvedValue({
      user: {
        userId: 'admin-1',
        email: 'admin@example.com',
        role: 'admin',
      },
      token: validToken,
    }),
    authenticate: vi.fn().mockResolvedValue(null),
    logout: vi.fn().mockResolvedValue(undefined),
    secureCookies: false,
    ...overrides,
  };
  const server = createApp({ authenticationApi: dependencies }).listen(
    0,
    '127.0.0.1',
  );
  servers.push(server);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const { port } = server.address() as AddressInfo;
  return { baseUrl: `http://127.0.0.1:${port}`, dependencies };
}

describe('authentication HTTP API', () => {
  it('sets a restrictive session cookie after valid login', async () => {
    const { baseUrl, dependencies } = await startApi();
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@example.com',
        password: 'correct-test-password',
      }),
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('set-cookie')).toContain(
      `${SESSION_COOKIE_NAME}=${validToken}`,
    );
    expect(response.headers.get('set-cookie')).toContain('HttpOnly');
    expect(response.headers.get('set-cookie')).toContain('SameSite=Strict');
    expect(response.headers.get('set-cookie')).not.toContain('Secure');
    expect(dependencies.login).toHaveBeenCalledWith(
      'admin@example.com',
      'correct-test-password',
    );
    await expect(response.json()).resolves.toEqual({
      user: {
        userId: 'admin-1',
        email: 'admin@example.com',
        role: 'admin',
      },
    });
  });

  it('returns a generic response for invalid credentials', async () => {
    const { baseUrl } = await startApi({
      login: vi.fn().mockRejectedValue(new InvalidCredentialsError()),
    });
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'unknown@example.com',
        password: 'wrong-password-value',
      }),
    });

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      code: 'INVALID_CREDENTIALS',
    });
  });

  it('rejects unexpected login fields before calling the service', async () => {
    const { baseUrl, dependencies } = await startApi();
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@example.com',
        password: 'correct-test-password',
        role: 'admin',
      }),
    });

    expect(response.status).toBe(422);
    expect(dependencies.login).not.toHaveBeenCalled();
  });

  it('returns the authenticated user from a valid session', async () => {
    const user = {
      userId: 'operator-1',
      email: 'operator@example.com',
      role: 'operator' as const,
    };
    const { baseUrl, dependencies } = await startApi({
      authenticate: vi.fn().mockResolvedValue(user),
    });
    const response = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { Cookie: `${SESSION_COOKIE_NAME}=${validToken}` },
    });

    expect(response.status).toBe(200);
    expect(dependencies.authenticate).toHaveBeenCalledWith(validToken);
    await expect(response.json()).resolves.toEqual({ user });
  });

  it('rejects a missing or invalid session', async () => {
    const { baseUrl, dependencies } = await startApi();
    const response = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { Cookie: `${SESSION_COOKIE_NAME}=forged` },
    });

    expect(response.status).toBe(401);
    expect(dependencies.authenticate).not.toHaveBeenCalled();
  });

  it('revokes the session and clears its cookie on logout', async () => {
    const { baseUrl, dependencies } = await startApi();
    const response = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: `${SESSION_COOKIE_NAME}=${validToken}` },
    });

    expect(response.status).toBe(204);
    expect(dependencies.logout).toHaveBeenCalledWith(validToken);
    expect(response.headers.get('set-cookie')).toContain(
      `${SESSION_COOKIE_NAME}=;`,
    );
  });

  it('makes logout idempotent without a cookie', async () => {
    const { baseUrl, dependencies } = await startApi();
    const response = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
    });

    expect(response.status).toBe(204);
    expect(dependencies.logout).not.toHaveBeenCalled();
  });

  it('parses only the named, well-formed session cookie', () => {
    expect(
      readSessionToken(`other=value; ${SESSION_COOKIE_NAME}=${validToken}`),
    ).toBe(validToken);
    expect(readSessionToken(`${SESSION_COOKIE_NAME}=invalid token`)).toBeNull();
    expect(readSessionToken(undefined)).toBeNull();
  });

  it('supplies the server-validated actor to the synchronization API', async () => {
    const executeRun = vi.fn().mockResolvedValue({
      runId: 'run-1',
      status: 'completed',
    });
    const authenticationApi: AuthenticationHttpDependencies = {
      login: vi.fn(),
      authenticate: vi.fn().mockResolvedValue({
        userId: 'operator-from-session',
        email: 'operator@example.com',
        role: 'operator',
      }),
      logout: vi.fn(),
      secureCookies: false,
    };
    const server = createApp({
      authenticationApi,
      synchronization: {
        listApprovedPlans: vi.fn(),
        listRuns: vi.fn(),
        prepareRun: vi.fn(),
        prepareRetry: vi.fn(),
        findPlan: vi.fn(),
        findRun: vi.fn(),
        executeRun,
      },
    }).listen(0, '127.0.0.1');
    servers.push(server);
    await new Promise<void>((resolve) => server.once('listening', resolve));
    const { port } = server.address() as AddressInfo;

    const response = await fetch(
      `http://127.0.0.1:${port}/api/sync-runs/run-1/execute`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `${SESSION_COOKIE_NAME}=${validToken}`,
          'X-User-Id': 'forged-user',
        },
        body: JSON.stringify({ confirm: true }),
      },
    );

    expect(response.status).toBe(200);
    expect(executeRun).toHaveBeenCalledWith('run-1', 'operator-from-session');
  });
});

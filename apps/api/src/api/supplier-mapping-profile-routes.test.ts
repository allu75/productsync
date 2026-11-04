import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUser } from '../auth/auth-service.js';
import { SupplierMappingProfileConflictError } from '../db/supplier-mapping-profile-repository.js';
import type { SupplierMappingProfile } from '../importing/mapping-profile.js';
import {
  createSupplierMappingProfileRouter,
  type SupplierMappingProfileApiDependencies,
} from './supplier-mapping-profile-routes.js';

const servers: Server[] = [];

afterEach(async () => {
  await Promise.all(
    servers.splice(0).map(
      (server) =>
        new Promise<void>((resolve, reject) =>
          server.close((error) => (error ? reject(error) : resolve())),
        ),
    ),
  );
});

const document = {
  name: 'Alternate supplier',
  source: { format: 'csv' as const, delimiter: 'semicolon' as const },
  groupingSourceField: 'parent_code',
  mappings: [
    {
      sourceField: 'parent_code',
      target: {
        kind: 'field' as const,
        field: 'group.externalGroupReference' as const,
      },
      transformations: [{ kind: 'trim' as const }],
    },
  ],
};

function stored(profile: SupplierMappingProfile, version = 1) {
  return {
    profile,
    version,
    createdByUserId: 'operator-1',
    updatedByUserId: 'operator-1',
    createdAt: new Date('2026-11-04T12:00:00.000Z'),
    updatedAt: new Date('2026-11-04T12:00:00.000Z'),
  };
}

async function startApi(options: {
  actor?: AuthenticatedUser;
  dependencies?: Partial<SupplierMappingProfileApiDependencies>;
} = {}) {
  const profile = { profileId: 'profile-1', ...document };
  const dependencies = {
    listProfiles: vi.fn().mockResolvedValue([stored(profile)]),
    findProfile: vi.fn().mockResolvedValue(stored(profile)),
    createProfile: vi.fn().mockImplementation((input) =>
      Promise.resolve(stored(input)),
    ),
    updateProfile: vi.fn().mockImplementation((input) =>
      Promise.resolve(stored(input, 2)),
    ),
    createProfileId: () => 'profile-1',
    ...options.dependencies,
  } as SupplierMappingProfileApiDependencies;
  const app = express();
  app.use(express.json());
  if (options.actor) {
    app.use((_request, response, next) => {
      response.locals.authenticatedUser = options.actor;
      next();
    });
  }
  app.use('/api', createSupplierMappingProfileRouter(dependencies));
  const server = app.listen(0, '127.0.0.1');
  servers.push(server);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const { port } = server.address() as AddressInfo;
  return { baseUrl: `http://127.0.0.1:${port}`, dependencies };
}

const operator: AuthenticatedUser = {
  userId: 'operator-1',
  email: 'operator@example.com',
  role: 'operator',
};

describe('supplier mapping profile HTTP API', () => {
  it('requires a personal session', async () => {
    const { baseUrl, dependencies } = await startApi();
    const response = await fetch(`${baseUrl}/api/supplier-mapping-profiles`);

    expect(response.status).toBe(401);
    expect(dependencies.listProfiles).not.toHaveBeenCalled();
  });

  it('allows an operator to list profiles', async () => {
    const { baseUrl } = await startApi({ actor: operator });
    const response = await fetch(`${baseUrl}/api/supplier-mapping-profiles`);

    expect(response.status).toBe(200);
    const body = (await response.json()) as { profiles: unknown[] };
    expect(body.profiles).toHaveLength(1);
  });

  it('creates a profile with server and session identities', async () => {
    const { baseUrl, dependencies } = await startApi({ actor: operator });
    const response = await fetch(`${baseUrl}/api/supplier-mapping-profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(document),
    });

    expect(response.status).toBe(201);
    expect(dependencies.createProfile).toHaveBeenCalledWith(
      { profileId: 'profile-1', ...document },
      'operator-1',
    );
  });

  it('rejects an invalid profile before persistence', async () => {
    const { baseUrl, dependencies } = await startApi({ actor: operator });
    const response = await fetch(`${baseUrl}/api/supplier-mapping-profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...document, mappings: [] }),
    });

    expect(response.status).toBe(422);
    expect(dependencies.createProfile).not.toHaveBeenCalled();
  });

  it('passes the expected version when updating', async () => {
    const { baseUrl, dependencies } = await startApi({ actor: operator });
    const response = await fetch(
      `${baseUrl}/api/supplier-mapping-profiles/profile-1`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...document, expectedVersion: 1 }),
      },
    );

    expect(response.status).toBe(200);
    expect(dependencies.updateProfile).toHaveBeenCalledWith(
      { profileId: 'profile-1', ...document },
      'operator-1',
      1,
    );
  });

  it('returns a safe conflict response for stale versions', async () => {
    const { baseUrl } = await startApi({
      actor: operator,
      dependencies: {
        updateProfile: vi.fn().mockRejectedValue(
          new SupplierMappingProfileConflictError('internal detail'),
        ),
      },
    });
    const response = await fetch(
      `${baseUrl}/api/supplier-mapping-profiles/profile-1`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...document, expectedVersion: 1 }),
      },
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      code: 'SUPPLIER_MAPPING_PROFILE_CONFLICT',
    });
  });

  it('returns 404 when a profile does not exist', async () => {
    const { baseUrl } = await startApi({
      actor: operator,
      dependencies: { findProfile: vi.fn().mockResolvedValue(null) },
    });
    const response = await fetch(
      `${baseUrl}/api/supplier-mapping-profiles/missing`,
    );

    expect(response.status).toBe(404);
  });
});

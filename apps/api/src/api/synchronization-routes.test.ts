import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RequestHandler } from 'express';
import { createApp } from '../app.js';
import type { SynchronizationApiDependencies } from './synchronization-routes.js';

const servers: Server[] = [];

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
  dependencies?: Partial<SynchronizationApiDependencies>;
  actor?: { userId: string; role: 'admin' | 'operator' };
}) {
  const dependencies = {
    listApprovedPlans: vi.fn().mockResolvedValue([
      {
        planId: 'plan-1',
        importRunId: 'import-1',
        status: 'ready-for-approval',
        approvedAt: '2026-11-06T12:00:00.000Z',
        note: null,
        fieldChanges: 2,
        creations: 0,
        blockers: 0,
      },
    ]),
    listRuns: vi.fn().mockResolvedValue([
      {
        runId: 'run-1',
        planId: 'plan-1',
        initiatedByUserId: 'operator-1',
        retryOfRunId: null,
        status: 'completed',
        preparedAt: '2026-11-06T12:05:00.000Z',
        startedAt: '2026-11-06T12:06:00.000Z',
        completedAt: '2026-11-06T12:07:00.000Z',
        summary: {
          totalActions: 2,
          pendingActions: 0,
          succeededActions: 2,
          blockedActions: 0,
          failedActions: 0,
        },
      },
    ]),
    findPlan: vi.fn().mockResolvedValue({ planId: 'plan-1' }),
    prepareRun: vi.fn().mockResolvedValue({
      runId: '11111111-1111-4111-8111-111111111111',
      planId: 'plan-1',
      status: 'prepared',
      summary: { totalActions: 2 },
    }),
    prepareRetry: vi.fn().mockResolvedValue({
      runId: '22222222-2222-4222-8222-222222222222',
      planId: 'plan-1',
      status: 'prepared',
      retryOfRunId: 'run-1',
      summary: { totalActions: 1 },
    }),
    findRun: vi.fn().mockResolvedValue({ runId: 'run-1', status: 'prepared' }),
    executeRun: vi.fn().mockResolvedValue({
      runId: 'run-1',
      status: 'completed',
    }),
    ...options.dependencies,
  } as unknown as SynchronizationApiDependencies;
  const authentication: RequestHandler | undefined = options.actor
    ? (_request, response, next) => {
        response.locals.actor = options.actor;
        next();
      }
    : undefined;
  const app = createApp({
    synchronization: dependencies,
    ...(authentication ? { authentication } : {}),
  });
  const server = app.listen(0, '127.0.0.1');
  servers.push(server);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const { port } = server.address() as AddressInfo;
  return { baseUrl: `http://127.0.0.1:${port}`, dependencies };
}

describe('synchronization HTTP API', () => {
  it('lists the authenticated actor approved plans', async () => {
    const { baseUrl, dependencies } = await startApi({
      actor: { userId: 'operator-1', role: 'operator' },
    });
    const response = await fetch(`${baseUrl}/api/change-plans`);
    expect(response.status).toBe(200);
    expect(dependencies.listApprovedPlans).toHaveBeenCalledWith('operator-1');
    await expect(response.json()).resolves.toEqual({
      plans: [expect.objectContaining({ planId: 'plan-1', fieldChanges: 2 })],
    });
  });

  it('returns a stored change plan', async () => {
    const { baseUrl } = await startApi({
      actor: { userId: 'operator-1', role: 'operator' },
    });
    const response = await fetch(`${baseUrl}/api/change-plans/plan-1`);
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      plan: { planId: 'plan-1' },
    });
  });

  it('lists only the authenticated actor synchronization runs', async () => {
    const { baseUrl, dependencies } = await startApi({
      actor: { userId: 'operator-1', role: 'operator' },
    });
    const response = await fetch(`${baseUrl}/api/sync-runs`);
    expect(response.status).toBe(200);
    expect(dependencies.listRuns).toHaveBeenCalledWith('operator-1');
    await expect(response.json()).resolves.toEqual({
      runs: [expect.objectContaining({ runId: 'run-1', status: 'completed' })],
    });
  });

  it('prepares an owned approved plan without executing it', async () => {
    const { baseUrl, dependencies } = await startApi({
      actor: { userId: 'operator-1', role: 'operator' },
    });
    const requestId = '11111111-1111-4111-8111-111111111111';
    const response = await fetch(`${baseUrl}/api/change-plans/plan-1/prepare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm: true, requestId }),
    });
    expect(response.status).toBe(201);
    expect(dependencies.prepareRun).toHaveBeenCalledWith(
      'plan-1',
      'operator-1',
      requestId,
    );
    expect(dependencies.executeRun).not.toHaveBeenCalled();
  });

  it('requires explicit confirmation before preparing a run', async () => {
    const { baseUrl, dependencies } = await startApi({
      actor: { userId: 'operator-1', role: 'operator' },
    });
    const response = await fetch(`${baseUrl}/api/change-plans/plan-1/prepare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm: false, requestId: crypto.randomUUID() }),
    });
    expect(response.status).toBe(422);
    expect(dependencies.prepareRun).not.toHaveBeenCalled();
  });

  it('hides an unowned approved plan during preparation', async () => {
    const { baseUrl } = await startApi({
      dependencies: { prepareRun: vi.fn().mockResolvedValue(null) },
      actor: { userId: 'operator-1', role: 'operator' },
    });
    const response = await fetch(`${baseUrl}/api/change-plans/plan-2/prepare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        confirm: true,
        requestId: crypto.randomUUID(),
      }),
    });
    expect(response.status).toBe(404);
  });

  it('returns 404 for a missing run', async () => {
    const { baseUrl } = await startApi({
      dependencies: { findRun: vi.fn().mockResolvedValue(null) },
      actor: { userId: 'operator-1', role: 'operator' },
    });
    const response = await fetch(`${baseUrl}/api/sync-runs/missing`);
    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      code: 'SYNC_RUN_NOT_FOUND',
    });
  });

  it('prepares an owned selective retry without executing it', async () => {
    const { baseUrl, dependencies } = await startApi({
      actor: { userId: 'operator-1', role: 'operator' },
    });
    const requestId = '22222222-2222-4222-8222-222222222222';
    const response = await fetch(`${baseUrl}/api/sync-runs/run-1/retry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm: true, requestId }),
    });

    expect(response.status).toBe(201);
    expect(dependencies.prepareRetry).toHaveBeenCalledWith(
      'run-1',
      'operator-1',
      requestId,
    );
    expect(dependencies.executeRun).not.toHaveBeenCalled();
  });

  it('requires explicit confirmation before preparing a retry', async () => {
    const { baseUrl, dependencies } = await startApi({
      actor: { userId: 'operator-1', role: 'operator' },
    });
    const response = await fetch(`${baseUrl}/api/sync-runs/run-1/retry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm: false, requestId: crypto.randomUUID() }),
    });

    expect(response.status).toBe(422);
    expect(dependencies.prepareRetry).not.toHaveBeenCalled();
  });

  it('protects plan and run reads without authenticated context', async () => {
    const { baseUrl, dependencies } = await startApi({});
    const [planResponse, runResponse, prepareResponse] = await Promise.all([
      fetch(`${baseUrl}/api/change-plans/plan-1`),
      fetch(`${baseUrl}/api/sync-runs/run-1`),
      fetch(`${baseUrl}/api/change-plans/plan-1/prepare`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          confirm: true,
          requestId: crypto.randomUUID(),
        }),
      }),
    ]);
    expect(planResponse.status).toBe(401);
    expect(runResponse.status).toBe(401);
    expect(prepareResponse.status).toBe(401);
    expect(dependencies.findPlan).not.toHaveBeenCalled();
    expect(dependencies.findRun).not.toHaveBeenCalled();
    expect(dependencies.prepareRun).not.toHaveBeenCalled();

    const listResponse = await fetch(`${baseUrl}/api/change-plans`);
    expect(listResponse.status).toBe(401);
    expect(dependencies.listApprovedPlans).not.toHaveBeenCalled();
  });

  it('refuses execution without authenticated server context', async () => {
    const { baseUrl, dependencies } = await startApi({});
    const response = await fetch(`${baseUrl}/api/sync-runs/run-1/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm: true, userId: 'forged-user' }),
    });
    expect(response.status).toBe(401);
    expect(dependencies.executeRun).not.toHaveBeenCalled();
  });

  it('lets an authenticated operator execute their prepared run', async () => {
    const { baseUrl, dependencies } = await startApi({
      actor: { userId: 'operator-1', role: 'operator' },
    });
    const response = await fetch(`${baseUrl}/api/sync-runs/run-1/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm: true }),
    });
    expect(response.status).toBe(200);
    expect(dependencies.executeRun).toHaveBeenCalledWith('run-1', 'operator-1');
  });

  it('hides a run that is not owned by the authenticated actor', async () => {
    const { baseUrl, dependencies } = await startApi({
      dependencies: { executeRun: vi.fn().mockResolvedValue(null) },
      actor: { userId: 'operator-1', role: 'operator' },
    });
    const response = await fetch(`${baseUrl}/api/sync-runs/run-2/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm: true }),
    });
    expect(response.status).toBe(404);
    expect(dependencies.executeRun).toHaveBeenCalledWith('run-2', 'operator-1');
  });

  it('requires explicit execution confirmation', async () => {
    const { baseUrl, dependencies } = await startApi({
      actor: { userId: 'admin-1', role: 'admin' },
    });
    const response = await fetch(`${baseUrl}/api/sync-runs/run-1/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm: false }),
    });
    expect(response.status).toBe(422);
    expect(dependencies.executeRun).not.toHaveBeenCalled();
  });

  it('uses the authenticated actor identity for execution', async () => {
    const { baseUrl, dependencies } = await startApi({
      actor: { userId: 'admin-1', role: 'admin' },
    });
    const response = await fetch(`${baseUrl}/api/sync-runs/run-1/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm: true }),
    });
    expect(response.status).toBe(200);
    expect(dependencies.executeRun).toHaveBeenCalledWith('run-1', 'admin-1');
  });

  it('returns a generic error without exposing internal details', async () => {
    const { baseUrl } = await startApi({
      dependencies: {
        findPlan: vi
          .fn()
          .mockRejectedValue(new Error('database password leaked')),
      },
      actor: { userId: 'admin-1', role: 'admin' },
    });
    const response = await fetch(`${baseUrl}/api/change-plans/plan-1`);
    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      code: 'INTERNAL_SERVER_ERROR',
    });
  });
});

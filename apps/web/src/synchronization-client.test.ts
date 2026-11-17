import { describe, expect, it, vi } from 'vitest';
import {
  listApprovedChangePlans,
  listSynchronizationHistory,
  executeSynchronization,
  prepareSynchronizationRetry,
  prepareSynchronization,
  SynchronizationRequestError,
} from './synchronization-client.js';

describe('synchronization client', () => {
  it('reads the personal synchronization history', async () => {
    const fetchImplementation = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          runs: [
            {
              runId: 'run-1',
              planId: 'plan-1',
              status: 'completed',
              preparedAt: '2026-11-06T12:00:00.000Z',
              startedAt: '2026-11-06T12:01:00.000Z',
              completedAt: '2026-11-06T12:02:00.000Z',
              retryOfRunId: null,
              summary: {
                totalActions: 2,
                pendingActions: 0,
                succeededActions: 2,
                blockedActions: 0,
                failedActions: 0,
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await expect(
      listSynchronizationHistory(fetchImplementation),
    ).resolves.toEqual([
      expect.objectContaining({
        runId: 'run-1',
        planId: 'plan-1',
        status: 'completed',
        succeededActions: 2,
      }),
    ]);
    expect(fetchImplementation).toHaveBeenCalledWith('/api/sync-runs', {
      credentials: 'include',
    });
  });

  it('reads approved change plan summaries', async () => {
    const fetchImplementation = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          plans: [
            {
              planId: 'plan-1',
              importRunId: 'import-1',
              status: 'ready-for-approval',
              approvedAt: '2026-11-06T12:00:00.000Z',
              note: 'Gennemgået',
              fieldChanges: 2,
              creations: 0,
              blockers: 0,
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await expect(listApprovedChangePlans(fetchImplementation)).resolves.toEqual(
      [expect.objectContaining({ planId: 'plan-1', fieldChanges: 2 })],
    );
    expect(fetchImplementation).toHaveBeenCalledWith('/api/change-plans', {
      credentials: 'include',
    });
  });

  it('rejects an invalid response', async () => {
    const fetchImplementation = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ plans: [{}] })));
    await expect(
      listApprovedChangePlans(fetchImplementation),
    ).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    } satisfies Partial<SynchronizationRequestError>);
  });

  it('prepares a synchronization after explicit confirmation', async () => {
    const fetchImplementation = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          run: {
            runId: 'run-1',
            planId: 'plan-1',
            status: 'prepared',
            summary: { totalActions: 2 },
          },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await expect(
      prepareSynchronization('plan-1', 'request-1', fetchImplementation),
    ).resolves.toEqual({
      runId: 'run-1',
      planId: 'plan-1',
      status: 'prepared',
      totalActions: 2,
    });
    expect(fetchImplementation).toHaveBeenCalledWith(
      '/api/change-plans/plan-1/prepare',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        body: JSON.stringify({ confirm: true, requestId: 'request-1' }),
      }),
    );
  });

  it('rejects an invalid prepared run response', async () => {
    const fetchImplementation = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ run: {} })));
    await expect(
      prepareSynchronization('plan-1', 'request-1', fetchImplementation),
    ).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });

  it('prepares a selective retry without starting it', async () => {
    const fetchImplementation = vi.fn().mockResolvedValue(
      Response.json(
        {
          run: {
            runId: 'retry-1',
            planId: 'plan-1',
            status: 'prepared',
            summary: { totalActions: 1 },
          },
        },
        { status: 201 },
      ),
    );

    await expect(
      prepareSynchronizationRetry('run-1', 'retry-1', fetchImplementation),
    ).resolves.toEqual({
      runId: 'retry-1',
      planId: 'plan-1',
      status: 'prepared',
      totalActions: 1,
    });
    expect(fetchImplementation).toHaveBeenCalledWith(
      '/api/sync-runs/run-1/retry',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ confirm: true, requestId: 'retry-1' }),
      }),
    );
  });

  it('executes a prepared synchronization after explicit confirmation', async () => {
    const fetchImplementation = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          run: {
            runId: 'run-1',
            status: 'completed',
            summary: {
              totalActions: 1,
              pendingActions: 0,
              succeededActions: 1,
              blockedActions: 0,
              failedActions: 0,
            },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await expect(
      executeSynchronization('run-1', fetchImplementation),
    ).resolves.toEqual({
      runId: 'run-1',
      status: 'completed',
      totalActions: 1,
      succeededActions: 1,
      blockedActions: 0,
      failedActions: 0,
    });
    expect(fetchImplementation).toHaveBeenCalledWith(
      '/api/sync-runs/run-1/execute',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        body: JSON.stringify({ confirm: true }),
      }),
    );
  });

  it('rejects an invalid execution response', async () => {
    const fetchImplementation = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ run: {} })));
    await expect(
      executeSynchronization('run-1', fetchImplementation),
    ).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });
});

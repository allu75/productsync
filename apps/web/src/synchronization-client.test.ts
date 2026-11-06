import { describe, expect, it, vi } from 'vitest';
import {
  listApprovedChangePlans,
  prepareSynchronization,
  SynchronizationRequestError,
} from './synchronization-client.js';

describe('synchronization client', () => {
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
});

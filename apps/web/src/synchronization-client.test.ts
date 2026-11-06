import { describe, expect, it, vi } from 'vitest';
import {
  listApprovedChangePlans,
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
});

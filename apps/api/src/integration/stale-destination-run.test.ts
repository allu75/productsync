import type { Kysely } from 'kysely';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DB } from '../db/generated.js';
import { approveChangePlan } from '../planning/change-plan-approval.js';
import type { ChangePlan } from '../planning/change-plan.js';

const mocks = vi.hoisted(() => ({
  findChangePlan: vi.fn(),
  findChangePlanApproval: vi.fn(),
  startStoredSyncRun: vi.fn(),
  recordStoredSyncActionResult: vi.fn(),
  completeStoredSyncRun: vi.fn(),
}));

vi.mock('../db/change-plan-repository.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../db/change-plan-repository.js')>()),
  findChangePlan: mocks.findChangePlan,
  findChangePlanApproval: mocks.findChangePlanApproval,
}));
vi.mock('../db/sync-run-lifecycle-repository.js', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('../db/sync-run-lifecycle-repository.js')
  >()),
  startStoredSyncRun: mocks.startStoredSyncRun,
  recordStoredSyncActionResult: mocks.recordStoredSyncActionResult,
  completeStoredSyncRun: mocks.completeStoredSyncRun,
}));

import { executeStoredDescriptionRun } from '../synchronization/description-run-orchestrator.js';

const plan: ChangePlan = {
  planId: 'plan-stale-1',
  importRunId: 'import-stale-1',
  createdAt: '2026-11-17T20:00:00.000Z',
  status: 'ready-for-approval',
  updates: [
    {
      decisionId: 'decision-stale-1',
      candidateKey: 'candidate-stale-1',
      sourceVariantIndex: 0,
      destination: { productId: 20, variantId: null },
      field: 'description',
      expectedExistingValue: 'Værdi ved godkendelse',
      newValue: 'Godkendt leverandørværdi',
    },
  ],
  creations: [],
  blockers: [],
  summary: {
    newProducts: 0,
    updatedProducts: 1,
    affectedVariants: 1,
    fieldChanges: 1,
    keptExisting: 0,
    protectedFields: 0,
    informationalFields: 0,
    unchangedFields: 0,
    ignoredVariants: 0,
    unresolvedConflicts: 0,
  },
};
const approval = approveChangePlan(
  plan,
  { confirmed: true, note: null },
  {
    approvalId: 'approval-stale-1',
    actorUserId: 'operator-1',
    approvedAt: '2026-11-17T20:01:00.000Z',
  },
);
const run = {
  id: 'run-stale-1',
  plan_id: plan.planId,
  approval_id: approval.approvalId,
  plan_fingerprint: approval.planFingerprint,
  status: 'prepared',
  started_by_user_id: null,
};
const action = {
  id: `${run.id}:action:0`,
  action_type: 'field-update',
  action_index: 0,
  status: 'pending',
  action_json: structuredClone(plan.updates[0]),
};

function database(): Kysely<DB> {
  return {
    selectFrom(table: string) {
      const chain = {
        selectAll: () => chain,
        where: () => chain,
        orderBy: () => chain,
        executeTakeFirst: async () => (table === 'sync_runs' ? run : null),
        execute: async () =>
          table === 'sync_run_actions' ? [action] : [],
      };
      return chain;
    },
  } as unknown as Kysely<DB>;
}

function versionResponse(): Response {
  return new Response('<prestashop />', {
    headers: { 'PSWS-Version': '9.2.1' },
  });
}

describe('stale destination protection in a stored run', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findChangePlan.mockResolvedValue(plan);
    mocks.findChangePlanApproval.mockResolvedValue(approval);
    mocks.startStoredSyncRun.mockResolvedValue(undefined);
    mocks.recordStoredSyncActionResult.mockResolvedValue(undefined);
    mocks.completeStoredSyncRun.mockResolvedValue({
      runId: run.id,
      status: 'failed',
    });
  });

  it('blocks a value changed after approval and performs no PATCH', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(versionResponse())
      .mockResolvedValueOnce(
        Response.json({
          products: [
            { id: 20, description: 'Nyere værdi fra PrestaShop' },
          ],
        }),
      );
    const times = [
      '2026-11-17T20:02:00.000Z',
      '2026-11-17T20:02:01.000Z',
      '2026-11-17T20:02:02.000Z',
      '2026-11-17T20:02:03.000Z',
    ];

    await executeStoredDescriptionRun({
      database: database(),
      connection: {
        baseUrl: 'http://prestashop.test',
        apiKey: 'a'.repeat(32),
        languageId: 1,
      },
      runId: run.id,
      actorUserId: 'operator-1',
      fetchImplementation,
      now: () => times.shift()!,
    });

    expect(fetchImplementation).toHaveBeenCalledTimes(2);
    expect(
      fetchImplementation.mock.calls.some(
        ([, request]) => request?.method === 'PATCH',
      ),
    ).toBe(false);
    expect(mocks.recordStoredSyncActionResult).toHaveBeenCalledWith(
      expect.anything(),
      run.id,
      {
        actionId: action.id,
        status: 'blocked',
        error: {
          code: 'DESTINATION_VALUE_CHANGED',
          message:
            'PrestaShop-værdien er ændret efter planlægningen og skal vurderes igen.',
        },
      },
      expect.objectContaining({
        startedAt: '2026-11-17T20:02:01.000Z',
      }),
    );
  });
});

import type { Kysely } from 'kysely';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DB } from '../db/generated.js';
import { approveChangePlan } from '../planning/change-plan-approval.js';
import type { ChangePlan } from '../planning/change-plan.js';

const mocks = vi.hoisted(() => ({
  findChangePlan: vi.fn(),
  findChangePlanApproval: vi.fn(),
  executeApprovedDescriptionUpdate: vi.fn(),
  startStoredSyncRun: vi.fn(),
  recordStoredSyncActionResult: vi.fn(),
  completeStoredSyncRun: vi.fn(),
}));

vi.mock('../db/change-plan-repository.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../db/change-plan-repository.js')>()),
  findChangePlan: mocks.findChangePlan,
  findChangePlanApproval: mocks.findChangePlanApproval,
}));
vi.mock(
  '../adapters/prestashop/description-update-executor.js',
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import('../adapters/prestashop/description-update-executor.js')
    >()),
    executeApprovedDescriptionUpdate:
      mocks.executeApprovedDescriptionUpdate,
  }),
);
vi.mock('../db/sync-run-lifecycle-repository.js', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('../db/sync-run-lifecycle-repository.js')
  >()),
  startStoredSyncRun: mocks.startStoredSyncRun,
  recordStoredSyncActionResult: mocks.recordStoredSyncActionResult,
  completeStoredSyncRun: mocks.completeStoredSyncRun,
}));

import {
  DescriptionRunOrchestrationError,
  executeStoredDescriptionRun,
} from '../synchronization/description-run-orchestrator.js';

const plan: ChangePlan = {
  planId: 'plan-multi-1',
  importRunId: 'import-1',
  createdAt: '2026-11-16T20:00:00.000Z',
  status: 'ready-for-approval',
  updates: [
    {
      decisionId: 'decision-1',
      candidateKey: 'candidate-1',
      sourceVariantIndex: 0,
      destination: { productId: 20, variantId: null },
      field: 'description',
      expectedExistingValue: 'Original 1',
      newValue: 'Approved 1',
    },
    {
      decisionId: 'decision-2',
      candidateKey: 'candidate-2',
      sourceVariantIndex: 0,
      destination: { productId: 21, variantId: null },
      field: 'description',
      expectedExistingValue: 'Original 2',
      newValue: 'Approved 2',
    },
  ],
  creations: [],
  blockers: [],
  summary: {
    newProducts: 0,
    updatedProducts: 2,
    affectedVariants: 2,
    fieldChanges: 2,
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
    approvalId: 'approval-multi-1',
    actorUserId: 'operator-1',
    approvedAt: '2026-11-16T20:01:00.000Z',
  },
);
const run = {
  id: 'run-multi-1',
  plan_id: plan.planId,
  approval_id: approval.approvalId,
  plan_fingerprint: approval.planFingerprint,
  status: 'prepared',
  started_by_user_id: null,
};
const actions = plan.updates.map((update, index) => ({
  id: `${run.id}:action:${index}`,
  action_type: 'field-update',
  action_index: index,
  status: 'pending',
  action_json: structuredClone(update),
}));

function databaseWith(actionRows = actions): Kysely<DB> {
  return {
    selectFrom(table: string) {
      const chain = {
        selectAll: () => chain,
        where: () => chain,
        orderBy: () => chain,
        executeTakeFirst: async () => (table === 'sync_runs' ? run : null),
        execute: async () =>
          table === 'sync_run_actions' ? actionRows : [],
      };
      return chain;
    },
  } as unknown as Kysely<DB>;
}

describe('approved multi-action synchronization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findChangePlan.mockResolvedValue(plan);
    mocks.findChangePlanApproval.mockResolvedValue(approval);
    mocks.executeApprovedDescriptionUpdate.mockResolvedValue({
      status: 'succeeded',
    });
    mocks.startStoredSyncRun.mockResolvedValue(undefined);
    mocks.recordStoredSyncActionResult.mockResolvedValue(undefined);
    mocks.completeStoredSyncRun.mockResolvedValue({
      runId: run.id,
      status: 'completed',
    });
  });

  it('executes every approved snapshot exactly once and no additional action', async () => {
    const times = [
      '2026-11-16T20:02:00.000Z',
      '2026-11-16T20:02:01.000Z',
      '2026-11-16T20:02:02.000Z',
      '2026-11-16T20:02:03.000Z',
      '2026-11-16T20:02:04.000Z',
      '2026-11-16T20:02:05.000Z',
    ];
    await executeStoredDescriptionRun({
      database: databaseWith(),
      connection: {
        baseUrl: 'http://prestashop.test',
        apiKey: 'a'.repeat(32),
        languageId: 1,
      },
      runId: run.id,
      actorUserId: 'operator-1',
      now: () => times.shift()!,
    });

    expect(mocks.executeApprovedDescriptionUpdate).toHaveBeenCalledTimes(2);
    expect(
      mocks.executeApprovedDescriptionUpdate.mock.calls.map(
        ([input]) => input.plan.updates,
      ),
    ).toEqual([[plan.updates[0]], [plan.updates[1]]]);
    expect(
      mocks.recordStoredSyncActionResult.mock.calls.map(
        ([, , command]) => command.actionId,
      ),
    ).toEqual(['run-multi-1:action:0', 'run-multi-1:action:1']);
  });

  it('rejects a changed stored snapshot before any adapter call', async () => {
    const changedActions = structuredClone(actions);
    changedActions[1]!.action_json.newValue = 'Not approved';

    await expect(
      executeStoredDescriptionRun({
        database: databaseWith(changedActions),
        connection: {
          baseUrl: 'http://prestashop.test',
          apiKey: 'a'.repeat(32),
          languageId: 1,
        },
        runId: run.id,
        actorUserId: 'operator-1',
      }),
    ).rejects.toBeInstanceOf(DescriptionRunOrchestrationError);
    expect(mocks.startStoredSyncRun).not.toHaveBeenCalled();
    expect(mocks.executeApprovedDescriptionUpdate).not.toHaveBeenCalled();
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Kysely } from 'kysely';
import { PrestaShopRequestError } from '../adapters/prestashop/request.js';
import type { DB } from '../db/generated.js';

const mocks = vi.hoisted(() => ({
  findChangePlan: vi.fn(),
  findChangePlanApproval: vi.fn(),
  executeApprovedProductCreation: vi.fn(),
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
  '../adapters/prestashop/product-create-executor.js',
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import('../adapters/prestashop/product-create-executor.js')
    >()),
    executeApprovedProductCreation: mocks.executeApprovedProductCreation,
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
  executeStoredProductCreateRun,
  ProductCreateRunOrchestrationError,
} from './product-create-run-orchestrator.js';

const creation = {
  candidateKey: 'candidate-1',
  sourceVariantIndexes: [0],
  variants: [],
  plan: { reference: 'NEW-1' },
};
const plan = {
  planId: 'plan-1',
  updates: [],
  creations: [creation],
};
const approval = {
  approvalId: 'approval-1',
  planFingerprint: 'a'.repeat(64),
};
const run = {
  id: 'run-1',
  plan_id: 'plan-1',
  approval_id: 'approval-1',
  plan_fingerprint: 'a'.repeat(64),
  status: 'prepared',
  started_by_user_id: null,
};
const action = {
  id: 'run-1:action:0',
  action_type: 'product-create',
  action_index: 0,
  status: 'pending',
  action_json: creation,
};

function databaseWith(
  input: {
    run?: typeof run;
    actions?: (typeof action)[];
  } = {},
): Kysely<DB> {
  return {
    selectFrom(table: string) {
      void table;
      const chain = {
        selectAll: () => chain,
        where: () => chain,
        orderBy: () => chain,
        executeTakeFirst: async () => input.run ?? run,
        execute: async () => input.actions ?? [action],
      };
      return chain;
    },
  } as unknown as Kysely<DB>;
}

describe('stored product creation orchestration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findChangePlan.mockResolvedValue(plan);
    mocks.findChangePlanApproval.mockResolvedValue(approval);
    mocks.executeApprovedProductCreation.mockResolvedValue({
      status: 'succeeded',
    });
    mocks.startStoredSyncRun.mockResolvedValue(undefined);
    mocks.recordStoredSyncActionResult.mockResolvedValue(undefined);
    mocks.completeStoredSyncRun.mockResolvedValue({
      runId: 'run-1',
      status: 'completed',
    });
  });

  it('records the administrator, executes the stored creation and completes', async () => {
    const times = [
      '2026-11-12T20:00:00Z',
      '2026-11-12T20:00:01Z',
      '2026-11-12T20:00:02Z',
      '2026-11-12T20:00:03Z',
    ];
    await executeStoredProductCreateRun({
      database: databaseWith(),
      connection: {
        baseUrl: 'http://prestashop.test',
        apiKey: 'a'.repeat(32),
        languageId: 1,
      },
      weightUnit: 'kg',
      runId: 'run-1',
      actorUserId: 'admin-1',
      operations: {} as never,
      now: () => times.shift()!,
    });

    expect(mocks.startStoredSyncRun).toHaveBeenCalledWith(
      expect.anything(),
      'run-1',
      {
        startedAt: '2026-11-12T20:00:00Z',
        actorUserId: 'admin-1',
      },
    );
    expect(mocks.executeApprovedProductCreation).toHaveBeenCalledWith(
      expect.objectContaining({ plan, approval }),
    );
    expect(mocks.recordStoredSyncActionResult).toHaveBeenCalledWith(
      expect.anything(),
      'run-1',
      {
        actionId: 'run-1:action:0',
        status: 'succeeded',
        error: null,
      },
      expect.anything(),
    );
  });

  it('rejects a run whose persisted action is not a product creation', async () => {
    await expect(
      executeStoredProductCreateRun({
        database: databaseWith({
          actions: [{ ...action, action_type: 'field-update' }],
        }),
        connection: {
          baseUrl: 'http://prestashop.test',
          apiKey: 'a'.repeat(32),
          languageId: 1,
        },
        weightUnit: 'kg',
        runId: 'run-1',
        actorUserId: 'admin-1',
      }),
    ).rejects.toBeInstanceOf(ProductCreateRunOrchestrationError);
    expect(mocks.startStoredSyncRun).not.toHaveBeenCalled();
    expect(mocks.executeApprovedProductCreation).not.toHaveBeenCalled();
  });

  it('records a classified retryable PrestaShop failure and completes the run', async () => {
    mocks.executeApprovedProductCreation.mockRejectedValue(
      new PrestaShopRequestError(
        'Forbindelsen til PrestaShop fik timeout.',
        'timeout',
        true,
      ),
    );

    await executeStoredProductCreateRun({
      database: databaseWith(),
      connection: {
        baseUrl: 'http://prestashop.test',
        apiKey: 'a'.repeat(32),
        languageId: 1,
      },
      weightUnit: 'kg',
      runId: 'run-1',
      actorUserId: 'admin-1',
      operations: {} as never,
    });

    expect(mocks.recordStoredSyncActionResult).toHaveBeenCalledWith(
      expect.anything(),
      'run-1',
      {
        actionId: 'run-1:action:0',
        status: 'failed',
        error: {
          code: 'PRESTASHOP_TIMEOUT',
          message: 'Forbindelsen til PrestaShop fik timeout.',
        },
      },
      expect.anything(),
    );
    expect(mocks.completeStoredSyncRun).toHaveBeenCalledOnce();
  });

  it('hides unexpected product creation details in the stored result', async () => {
    mocks.executeApprovedProductCreation.mockRejectedValue(
      new Error('secret internal detail'),
    );

    await executeStoredProductCreateRun({
      database: databaseWith(),
      connection: {
        baseUrl: 'http://prestashop.test',
        apiKey: 'a'.repeat(32),
        languageId: 1,
      },
      weightUnit: 'kg',
      runId: 'run-1',
      actorUserId: 'admin-1',
      operations: {} as never,
    });

    expect(mocks.recordStoredSyncActionResult).toHaveBeenCalledWith(
      expect.anything(),
      'run-1',
      {
        actionId: 'run-1:action:0',
        status: 'failed',
        error: {
          code: 'UNEXPECTED_EXECUTION_ERROR',
          message: 'Produktoprettelsen kunne ikke gennemføres.',
        },
      },
      expect.anything(),
    );
  });
});

import { describe, expect, it } from 'vitest';

import { recordConflictDecision } from '../conflicts/conflict-decision.js';
import { compareField } from '../conflicts/field-comparison.js';
import { approveChangePlan } from '../planning/change-plan-approval.js';
import { buildChangePlan } from '../planning/change-plan.js';
import {
  completeSyncRun,
  recordSyncActionResult,
  startSyncRun,
} from '../synchronization/sync-run-lifecycle.js';
import {
  prepareSelectiveRetrySyncRun,
  prepareSyncRun,
} from '../synchronization/sync-run.js';

describe('partial synchronization failure', () => {
  it('preserves a successful independent action when the next action fails', () => {
    const importRunId = 'partial-failure-import-1';
    const actorUserId = 'partial-failure-user-1';
    const firstDestination = { productId: 20, variantId: 40 };
    const secondDestination = { productId: 21, variantId: 41 };
    const firstComparison = compareField({
      field: 'weightGrams',
      existingValue: 200,
      supplierValue: 225,
      matchAssurance: 'safe',
    });
    const secondComparison = compareField({
      field: 'weightGrams',
      existingValue: 300,
      supplierValue: 325,
      matchAssurance: 'safe',
    });
    const firstDecision = recordConflictDecision(
      firstComparison,
      { action: 'use-supplier', note: 'Første vægt er kontrolleret.' },
      {
        decisionId: 'partial-failure-decision-1',
        importRunId,
        candidateKey: 'group:FAMILY-20',
        sourceVariantIndex: 0,
        destination: firstDestination,
        actorUserId,
        decidedAt: '2026-11-16T13:00:00+01:00',
      },
    );
    const secondDecision = recordConflictDecision(
      secondComparison,
      { action: 'use-supplier', note: 'Anden vægt er kontrolleret.' },
      {
        decisionId: 'partial-failure-decision-2',
        importRunId,
        candidateKey: 'group:FAMILY-21',
        sourceVariantIndex: 0,
        destination: secondDestination,
        actorUserId,
        decidedAt: '2026-11-16T13:00:01+01:00',
      },
    );
    const plan = buildChangePlan({
      planId: 'partial-failure-plan-1',
      importRunId,
      createdAt: '2026-11-16T13:01:00+01:00',
      comparisons: [
        {
          candidateKey: 'group:FAMILY-20',
          sourceVariantIndex: 0,
          destination: firstDestination,
          comparison: firstComparison,
        },
        {
          candidateKey: 'group:FAMILY-21',
          sourceVariantIndex: 0,
          destination: secondDestination,
          comparison: secondComparison,
        },
      ],
      decisions: [firstDecision, secondDecision],
      creations: [],
    });
    const approval = approveChangePlan(
      plan,
      { confirmed: true, note: 'Begge uafhængige handlinger er godkendt.' },
      {
        approvalId: 'partial-failure-approval-1',
        actorUserId,
        approvedAt: '2026-11-16T13:02:00+01:00',
      },
    );
    const prepared = prepareSyncRun(plan, approval, {
      runId: 'partial-failure-sync-1',
      initiatedByUserId: actorUserId,
      preparedAt: '2026-11-16T13:03:00+01:00',
      retryOfRunId: null,
    });
    expect(prepared.actions).toHaveLength(2);

    const running = startSyncRun(prepared, {
      actorUserId,
      startedAt: '2026-11-16T13:04:00+01:00',
    });
    const afterSuccess = recordSyncActionResult(
      running,
      {
        actionId: prepared.actions[0]!.actionId,
        status: 'succeeded',
        error: null,
      },
      {
        startedAt: '2026-11-16T13:04:01+01:00',
        completedAt: '2026-11-16T13:04:02+01:00',
      },
    );
    const afterFailure = recordSyncActionResult(
      afterSuccess,
      {
        actionId: prepared.actions[1]!.actionId,
        status: 'failed',
        error: {
          code: 'PRESTASHOP_TIMEOUT',
          message: 'PrestaShop svarede ikke inden for tidsgrænsen.',
        },
      },
      {
        startedAt: '2026-11-16T13:04:03+01:00',
        completedAt: '2026-11-16T13:04:04+01:00',
      },
    );
    const completed = completeSyncRun(afterFailure, {
      completedAt: '2026-11-16T13:04:05+01:00',
    });

    expect(completed).toMatchObject({
      status: 'partially-failed',
      summary: {
        totalActions: 2,
        pendingActions: 0,
        succeededActions: 1,
        blockedActions: 0,
        failedActions: 1,
      },
    });
    expect(completed.actions).toEqual([
      expect.objectContaining({
        actionId: prepared.actions[0]!.actionId,
        status: 'succeeded',
        error: null,
        actionSnapshot: expect.objectContaining({
          destination: firstDestination,
          newValue: 225,
        }),
      }),
      expect.objectContaining({
        actionId: prepared.actions[1]!.actionId,
        status: 'failed',
        error: {
          code: 'PRESTASHOP_TIMEOUT',
          message: 'PrestaShop svarede ikke inden for tidsgrænsen.',
        },
        actionSnapshot: expect.objectContaining({
          destination: secondDestination,
          newValue: 325,
        }),
      }),
    ]);

    const retry = prepareSelectiveRetrySyncRun(plan, approval, completed, {
      runId: 'partial-failure-sync-retry-1',
      initiatedByUserId: actorUserId,
      preparedAt: '2026-11-16T13:05:00+01:00',
      retryOfRunId: completed.runId,
    });

    expect(retry).toMatchObject({
      retryOfRunId: completed.runId,
      summary: { totalActions: 1, pendingActions: 1 },
    });
    expect(retry.actions).toEqual([
      expect.objectContaining({
        actionIndex: 0,
        status: 'pending',
        actionSnapshot: expect.objectContaining({
          destination: secondDestination,
          newValue: 325,
        }),
      }),
    ]);
    expect(
      retry.actions.some(
        (action) =>
          action.actionType === 'field-update' &&
          action.actionSnapshot.destination.productId ===
            firstDestination.productId &&
          action.actionSnapshot.destination.variantId ===
            firstDestination.variantId,
      ),
    ).toBe(false);

    const retryRunning = startSyncRun(retry, {
      actorUserId,
      startedAt: '2026-11-16T13:06:00+01:00',
    });
    const retrySucceeded = recordSyncActionResult(
      retryRunning,
      {
        actionId: retry.actions[0]!.actionId,
        status: 'succeeded',
        error: null,
      },
      {
        startedAt: '2026-11-16T13:06:01+01:00',
        completedAt: '2026-11-16T13:06:02+01:00',
      },
    );
    const retryCompleted = completeSyncRun(retrySucceeded, {
      completedAt: '2026-11-16T13:06:03+01:00',
    });

    expect(retryCompleted).toMatchObject({
      status: 'completed',
      retryOfRunId: completed.runId,
      summary: {
        totalActions: 1,
        succeededActions: 1,
        failedActions: 0,
      },
    });
  });
});

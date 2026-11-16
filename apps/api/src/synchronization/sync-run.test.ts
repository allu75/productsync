import { describe, expect, it } from 'vitest';
import { compareField } from '../conflicts/field-comparison.js';
import { recordConflictDecision } from '../conflicts/conflict-decision.js';
import { approveChangePlan } from '../planning/change-plan-approval.js';
import { buildChangePlan } from '../planning/change-plan.js';
import {
  prepareSelectiveRetrySyncRun,
  prepareSyncRun,
  SyncRunPreparationError,
} from './sync-run.js';

function approvedPlan() {
  const comparison = compareField({
    field: 'description',
    existingValue: 'Gammel',
    supplierValue: 'Ny',
    matchAssurance: 'safe',
  });
  const destination = { productId: 20, variantId: null };
  const decision = recordConflictDecision(
    comparison,
    { action: 'use-supplier', note: 'Godkendt.' },
    {
      decisionId: 'decision-1',
      importRunId: 'import-1',
      candidateKey: 'supplier:existing',
      sourceVariantIndex: 0,
      destination,
      actorUserId: 'reviewer-1',
      decidedAt: '2026-11-02T10:00:00+01:00',
    },
  );
  const plan = buildChangePlan({
    planId: 'plan-1',
    importRunId: 'import-1',
    createdAt: '2026-11-02T10:01:00+01:00',
    comparisons: [
      {
        candidateKey: 'supplier:existing',
        sourceVariantIndex: 0,
        destination,
        comparison,
      },
    ],
    decisions: [decision],
    creations: [
      {
        candidateKey: 'supplier:new',
        sourceVariantIndexes: [1, 2],
        variants: [
          {
            sourceVariantIndex: 1,
            supplierSku: 'NEW-001-BLUE',
            ean: '5701234567898',
            name: 'Nyt produkt, blå',
            attributes: [{ name: 'Farve', value: 'Blå' }],
            weightGrams: 780,
          },
          {
            sourceVariantIndex: 2,
            supplierSku: 'NEW-001-RED',
            ean: null,
            name: 'Nyt produkt, rød',
            attributes: [{ name: 'Farve', value: 'Rød' }],
            weightGrams: 0,
          },
        ],
        plan: {
          languageId: 1,
          shopId: 1,
          categoryId: 2,
          taxRulesGroupId: 0,
          productType: 'combinations',
          reference: 'NEW-001',
          name: 'Nyt produkt',
          linkRewrite: 'nyt-produkt',
        },
      },
    ],
  });
  const approval = approveChangePlan(
    plan,
    { confirmed: true, note: null },
    {
      approvalId: 'approval-1',
      actorUserId: 'approver-1',
      approvedAt: '2026-11-02T10:02:00+01:00',
    },
  );
  return { plan, approval };
}

const context = {
  runId: 'sync-1',
  initiatedByUserId: 'operator-1',
  preparedAt: '2026-11-02T10:03:00+01:00',
  retryOfRunId: null,
};

describe('prepareSyncRun', () => {
  it('creates one pending action per approved update and creation', () => {
    const { plan, approval } = approvedPlan();
    const run = prepareSyncRun(plan, approval, context);

    expect(run.status).toBe('prepared');
    expect(run.actions).toHaveLength(2);
    expect(run.actions.map(({ actionType }) => actionType)).toEqual([
      'field-update',
      'product-create',
    ]);
    expect(run.summary).toEqual({
      totalActions: 2,
      pendingActions: 2,
      succeededActions: 0,
      blockedActions: 0,
      failedActions: 0,
    });
  });

  it('preserves destination and source variants per action', () => {
    const { plan, approval } = approvedPlan();
    const run = prepareSyncRun(plan, approval, context);

    expect(run.actions[0]).toEqual(
      expect.objectContaining({
        actionId: 'sync-1:action:0',
        sourceVariantIndexes: [0],
        destination: { productId: 20, variantId: null },
        field: 'description',
      }),
    );
    expect(run.actions[1]).toEqual(
      expect.objectContaining({
        actionId: 'sync-1:action:1',
        sourceVariantIndexes: [1, 2],
        destination: null,
        field: null,
      }),
    );
  });

  it('records an optional retry relation without changing actions', () => {
    const { plan, approval } = approvedPlan();
    const run = prepareSyncRun(plan, approval, {
      ...context,
      runId: 'sync-2',
      retryOfRunId: 'sync-1',
    });

    expect(run.retryOfRunId).toBe('sync-1');
    expect(run.actions).toHaveLength(2);
  });

  it('prepares a selective retry with only failed or blocked actions', () => {
    const { plan, approval } = approvedPlan();
    const run = prepareSelectiveRetrySyncRun(
      plan,
      approval,
      {
        runId: 'sync-1',
        status: 'partially-failed',
        actions: [
          { actionIndex: 0, status: 'succeeded' },
          { actionIndex: 1, status: 'failed' },
        ],
      },
      { ...context, runId: 'sync-2', retryOfRunId: 'sync-1' },
    );

    expect(run.retryOfRunId).toBe('sync-1');
    expect(run.actions).toEqual([
      expect.objectContaining({
        actionId: 'sync-2:action:0',
        actionIndex: 0,
        actionType: 'product-create',
        candidateKey: 'supplier:new',
      }),
    ]);
    expect(run.summary).toEqual({
      totalActions: 1,
      pendingActions: 1,
      succeededActions: 0,
      blockedActions: 0,
      failedActions: 0,
    });
  });

  it('rejects retry of a successful run or a mismatched source', () => {
    const { plan, approval } = approvedPlan();
    const retryContext = {
      ...context,
      runId: 'sync-2',
      retryOfRunId: 'sync-1',
    };

    expect(() =>
      prepareSelectiveRetrySyncRun(
        plan,
        approval,
        {
          runId: 'sync-1',
          status: 'completed',
          actions: [{ actionIndex: 0, status: 'succeeded' }],
        },
        retryContext,
      ),
    ).toThrow(expect.objectContaining({ code: 'RETRY_SOURCE_NOT_FINISHED' }));
    expect(() =>
      prepareSelectiveRetrySyncRun(
        plan,
        approval,
        {
          runId: 'another-run',
          status: 'failed',
          actions: [{ actionIndex: 0, status: 'failed' }],
        },
        retryContext,
      ),
    ).toThrow(expect.objectContaining({ code: 'RETRY_RELATION_MISMATCH' }));
  });

  it('rejects a plan changed after approval', () => {
    const { plan, approval } = approvedPlan();
    plan.updates[0]!.newValue = 'Manipuleret';

    expect(() => prepareSyncRun(plan, approval, context)).toThrow(
      SyncRunPreparationError,
    );
  });

  it('rejects client-supplied extra audit fields', () => {
    const { plan, approval } = approvedPlan();

    expect(() =>
      prepareSyncRun(plan, approval, {
        ...context,
        planFingerprint: approval.planFingerprint,
      }),
    ).toThrow();
  });

  it('rejects a plan without executable actions', () => {
    const plan = buildChangePlan({
      planId: 'empty-plan',
      importRunId: 'import-1',
      createdAt: '2026-11-02T10:01:00+01:00',
      comparisons: [],
      decisions: [],
      creations: [],
    });
    const approval = approveChangePlan(
      plan,
      { confirmed: true, note: null },
      {
        approvalId: 'empty-approval',
        actorUserId: 'approver-1',
        approvedAt: '2026-11-02T10:02:00+01:00',
      },
    );

    expect(() => prepareSyncRun(plan, approval, context)).toThrow(
      expect.objectContaining({ code: 'EMPTY_CHANGE_PLAN' }),
    );
  });
});

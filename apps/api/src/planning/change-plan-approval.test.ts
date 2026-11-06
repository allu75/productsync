import { describe, expect, it } from 'vitest';
import { compareField } from '../conflicts/field-comparison.js';
import { recordConflictDecision } from '../conflicts/conflict-decision.js';
import { buildChangePlan } from './change-plan.js';
import {
  approvalMatchesPlan,
  approveChangePlan,
  calculateChangePlanApprovalBasisFingerprint,
  calculateChangePlanFingerprint,
  ChangePlanNotApprovableError,
} from './change-plan-approval.js';

function readyPlan() {
  const comparison = compareField({
    field: 'weightGrams',
    existingValue: 200,
    supplierValue: 225,
    matchAssurance: 'safe',
  });
  const destination = { productId: 20, variantId: null };
  const decision = recordConflictDecision(
    comparison,
    { action: 'use-supplier', note: 'Godkendt felt.' },
    {
      decisionId: 'decision-1',
      importRunId: 'run-1',
      candidateKey: 'supplier:wheel',
      sourceVariantIndex: 0,
      destination,
      actorUserId: 'reviewer-1',
      decidedAt: '2026-11-01T20:00:00+01:00',
    },
  );

  return buildChangePlan({
    planId: 'plan-1',
    importRunId: 'run-1',
    createdAt: '2026-11-01T20:05:00+01:00',
    comparisons: [
      {
        candidateKey: 'supplier:wheel',
        sourceVariantIndex: 0,
        destination,
        comparison,
      },
    ],
    decisions: [decision],
    creations: [],
  });
}

const command = { confirmed: true, note: 'Hele planen er gennemgået.' };
const context = {
  approvalId: 'approval-1',
  actorUserId: 'approver-1',
  approvedAt: '2026-11-01T20:10:00+01:00',
};

describe('approveChangePlan', () => {
  it('records an explicit approval with backend-owned audit context', () => {
    const plan = readyPlan();
    const approval = approveChangePlan(plan, command, context);

    expect(approval).toEqual(
      expect.objectContaining({
        approvalId: 'approval-1',
        planId: 'plan-1',
        importRunId: 'run-1',
        actorUserId: 'approver-1',
        approvedAt: '2026-11-01T20:10:00+01:00',
        note: 'Hele planen er gennemgået.',
        planFingerprint: expect.stringMatching(/^[a-f0-9]{64}$/),
      }),
    );
    expect(approval.planSnapshot).toEqual(plan);
    expect(approval.planSnapshot).not.toBe(plan);
  });

  it('requires an explicit true confirmation', () => {
    expect(() =>
      approveChangePlan(readyPlan(), { confirmed: false, note: null }, context),
    ).toThrow();
  });

  it('does not let the command provide audit identity', () => {
    expect(() =>
      approveChangePlan(
        readyPlan(),
        { ...command, actorUserId: 'forged-user' },
        context,
      ),
    ).toThrow();
  });

  it('rejects a blocked plan', () => {
    const plan = buildChangePlan({
      planId: 'blocked-plan',
      importRunId: 'run-1',
      createdAt: '2026-11-01T20:05:00+01:00',
      comparisons: [
        {
          candidateKey: 'supplier:wheel',
          sourceVariantIndex: 0,
          destination: { productId: 20, variantId: null },
          comparison: compareField({
            field: 'description',
            existingValue: 'A',
            supplierValue: 'B',
            matchAssurance: 'unresolved',
          }),
        },
      ],
      decisions: [],
      creations: [],
    });

    expect(() => approveChangePlan(plan, command, context)).toThrow(
      ChangePlanNotApprovableError,
    );
  });

  it('produces the same fingerprint despite object key insertion order', () => {
    const plan = readyPlan();
    const reordered = Object.fromEntries(
      Object.entries(plan).reverse(),
    ) as unknown as typeof plan;

    expect(calculateChangePlanFingerprint(reordered)).toBe(
      calculateChangePlanFingerprint(plan),
    );
  });

  it('keeps the approval basis stable when only technical metadata changes', () => {
    const plan = readyPlan();
    const rebuiltPlan = {
      ...plan,
      planId: 'rebuilt-plan',
      createdAt: '2026-11-06T13:00:00.000Z',
    };

    expect(calculateChangePlanApprovalBasisFingerprint(rebuiltPlan)).toBe(
      calculateChangePlanApprovalBasisFingerprint(plan),
    );
    expect(calculateChangePlanFingerprint(rebuiltPlan)).not.toBe(
      calculateChangePlanFingerprint(plan),
    );
  });

  it('matches only the exact approved plan and intact snapshot', () => {
    const plan = readyPlan();
    const approval = approveChangePlan(plan, command, context);
    expect(approvalMatchesPlan(approval, plan)).toBe(true);

    const changedPlan = structuredClone(plan);
    changedPlan.updates[0]!.newValue = 226;
    expect(approvalMatchesPlan(approval, changedPlan)).toBe(false);

    approval.planSnapshot.updates[0]!.newValue = 227;
    expect(approvalMatchesPlan(approval, plan)).toBe(false);
  });
});

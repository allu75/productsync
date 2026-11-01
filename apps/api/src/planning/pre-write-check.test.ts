import { describe, expect, it } from 'vitest';
import { compareField } from '../conflicts/field-comparison.js';
import { recordConflictDecision } from '../conflicts/conflict-decision.js';
import { approveChangePlan } from './change-plan-approval.js';
import { buildChangePlan, type PendingFieldComparison } from './change-plan.js';
import {
  ApprovedPlanMismatchError,
  checkApprovedPlanBeforeWrite,
  type CurrentDestinationValue,
} from './pre-write-check.js';

const destination = { productId: 20, variantId: null };

function approvedPlan() {
  const comparisons: PendingFieldComparison[] = [
    {
      candidateKey: 'supplier:wheel',
      sourceVariantIndex: 0,
      destination,
      comparison: compareField({
        field: 'weightGrams',
        existingValue: 200,
        supplierValue: 225,
        matchAssurance: 'safe',
      }),
    },
    {
      candidateKey: 'supplier:wheel',
      sourceVariantIndex: 0,
      destination,
      comparison: compareField({
        field: 'specification',
        existingValue: { hardness: '88A', profile: 'round' },
        supplierValue: { hardness: '90A', profile: 'round' },
        matchAssurance: 'safe',
      }),
    },
  ];
  const decisions = comparisons.map((item, index) =>
    recordConflictDecision(
      item.comparison,
      { action: 'use-supplier', note: 'Godkendt.' },
      {
        decisionId: `decision-${index + 1}`,
        importRunId: 'run-1',
        candidateKey: item.candidateKey,
        sourceVariantIndex: item.sourceVariantIndex,
        destination: item.destination,
        actorUserId: 'reviewer-1',
        decidedAt: '2026-11-01T20:00:00+01:00',
      },
    ),
  );
  const plan = buildChangePlan({
    planId: 'plan-1',
    importRunId: 'run-1',
    createdAt: '2026-11-01T20:05:00+01:00',
    comparisons,
    decisions,
    creations: [],
  });
  const approval = approveChangePlan(
    plan,
    { confirmed: true, note: null },
    {
      approvalId: 'approval-1',
      actorUserId: 'approver-1',
      approvedAt: '2026-11-01T20:10:00+01:00',
    },
  );
  return { plan, approval };
}

function check(currentValues: CurrentDestinationValue[]) {
  const { plan, approval } = approvedPlan();
  return checkApprovedPlanBeforeWrite({
    plan,
    approval,
    currentValues,
    checkedAt: '2026-11-01T20:11:00+01:00',
  });
}

describe('checkApprovedPlanBeforeWrite', () => {
  it('marks updates ready when current values still match the plan', () => {
    const result = check([
      { destination, field: 'weightGrams', value: 200 },
      {
        destination,
        field: 'specification',
        value: { profile: 'round', hardness: '88A' },
      },
    ]);

    expect(result.status).toBe('ready');
    expect(result.summary).toEqual({
      plannedUpdates: 2,
      readyUpdates: 2,
      blockedUpdates: 0,
    });
  });

  it('blocks only the field changed after planning', () => {
    const result = check([
      { destination, field: 'weightGrams', value: 210 },
      {
        destination,
        field: 'specification',
        value: { hardness: '88A', profile: 'round' },
      },
    ]);

    expect(result.status).toBe('partially-blocked');
    expect(result.readyUpdates.map((update) => update.field)).toEqual([
      'specification',
    ]);
    expect(result.blockedUpdates[0]).toEqual(
      expect.objectContaining({
        code: 'DESTINATION_VALUE_CHANGED',
        currentValue: 210,
      }),
    );
  });

  it('blocks an update when the current value is missing', () => {
    const result = check([
      {
        destination,
        field: 'specification',
        value: { hardness: '88A', profile: 'round' },
      },
    ]);

    expect(result.blockedUpdates[0]!.code).toBe('CURRENT_VALUE_MISSING');
  });

  it('blocks an ambiguous duplicate current value', () => {
    const result = check([
      { destination, field: 'weightGrams', value: 200 },
      { destination, field: 'weightGrams', value: 200 },
      {
        destination,
        field: 'specification',
        value: { hardness: '88A', profile: 'round' },
      },
    ]);

    expect(result.blockedUpdates[0]!.code).toBe('CURRENT_VALUE_DUPLICATE');
  });

  it('rejects a plan changed after approval', () => {
    const { plan, approval } = approvedPlan();
    plan.updates[0]!.newValue = 999;

    expect(() =>
      checkApprovedPlanBeforeWrite({
        plan,
        approval,
        currentValues: [],
        checkedAt: '2026-11-01T20:11:00+01:00',
      }),
    ).toThrow(ApprovedPlanMismatchError);
  });

  it('returns blocked when no planned update passes the check', () => {
    const result = check([]);

    expect(result.status).toBe('blocked');
    expect(result.readyUpdates).toEqual([]);
    expect(result.blockedUpdates).toHaveLength(2);
  });
});

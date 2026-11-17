import { describe, expect, it } from 'vitest';
import {
  ConflictDecisionNotAllowedError,
  recordConflictDecision,
} from '../conflicts/conflict-decision.js';
import {
  compareField,
  type FieldComparison,
} from '../conflicts/field-comparison.js';
import { approveChangePlan } from '../planning/change-plan-approval.js';
import {
  buildChangePlan,
  type PendingFieldComparison,
} from '../planning/change-plan.js';

const importRunId = 'field-protection-import-1';
const candidateKey = 'group:FIELD-PROTECTION';
const destination = { productId: 20, variantId: null };
const actorUserId = 'operator-1';

const comparisons = {
  description: compareField({
    field: 'description',
    existingValue: 'Eksisterende beskrivelse',
    supplierValue: 'Leverandørens beskrivelse',
    matchAssurance: 'safe',
  }),
  ean: compareField({
    field: 'ean',
    existingValue: null,
    supplierValue: '5701234567899',
    matchAssurance: 'safe',
  }),
  images: compareField({
    field: 'images',
    existingValue: [],
    supplierValue: ['https://supplier.test/image.jpg'],
    matchAssurance: 'manual-confirmed',
  }),
  salePrice: compareField({
    field: 'salePrice',
    existingValue: 399,
    supplierValue: 299,
    matchAssurance: 'safe',
  }),
  categories: compareField({
    field: 'categories',
    existingValue: ['Protective equipment'],
    supplierValue: ['Campaign'],
    matchAssurance: 'safe',
  }),
};

function pending(comparison: FieldComparison): PendingFieldComparison {
  return {
    candidateKey,
    sourceVariantIndex: 0,
    destination,
    comparison,
  };
}

function decision(
  id: string,
  comparison: FieldComparison,
  action: 'keep-existing' | 'use-supplier',
) {
  return recordConflictDecision(
    comparison,
    { action, note: 'Kontrolleret i samlet feltbeskyttelsestest.' },
    {
      decisionId: id,
      importRunId,
      candidateKey,
      sourceVariantIndex: 0,
      destination,
      actorUserId,
      decidedAt: '2026-11-17T08:00:00+01:00',
    },
  );
}

const pendingComparisons = Object.values(comparisons).map(pending);

describe('field protection through the change plan', () => {
  it('keeps an undecided value out of the plan and blocks approval', () => {
    const plan = buildChangePlan({
      planId: 'field-protection-blocked-plan',
      importRunId,
      createdAt: '2026-11-17T08:01:00+01:00',
      comparisons: pendingComparisons,
      decisions: [
        decision('ean-use-supplier', comparisons.ean, 'use-supplier'),
        decision('images-use-supplier', comparisons.images, 'use-supplier'),
      ],
      creations: [],
    });

    expect(plan.status).toBe('blocked');
    expect(plan.blockers).toContainEqual(
      expect.objectContaining({
        code: 'DECISION_REQUIRED',
        field: 'description',
      }),
    );
    expect(plan.updates).not.toContainEqual(
      expect.objectContaining({ field: 'description' }),
    );
    expect(() =>
      approveChangePlan(
        plan,
        { confirmed: true, note: null },
        {
          approvalId: 'blocked-approval',
          actorUserId,
          approvedAt: '2026-11-17T08:02:00+01:00',
        },
      ),
    ).toThrow('blokeret ændringsplan');
  });

  it('includes only actively approved missing EAN and images', () => {
    expect(() =>
      decision('sale-price-manipulation', comparisons.salePrice, 'use-supplier'),
    ).toThrow(ConflictDecisionNotAllowedError);
    expect(() =>
      decision('categories-manipulation', comparisons.categories, 'use-supplier'),
    ).toThrow(ConflictDecisionNotAllowedError);

    const plan = buildChangePlan({
      planId: 'field-protection-ready-plan',
      importRunId,
      createdAt: '2026-11-17T08:03:00+01:00',
      comparisons: pendingComparisons,
      decisions: [
        decision('description-keep', comparisons.description, 'keep-existing'),
        decision('ean-use-supplier', comparisons.ean, 'use-supplier'),
        decision('images-use-supplier', comparisons.images, 'use-supplier'),
      ],
      creations: [],
    });
    const approval = approveChangePlan(
      plan,
      { confirmed: true, note: 'Kun de to manglende felter godkendes.' },
      {
        approvalId: 'field-protection-approval',
        actorUserId,
        approvedAt: '2026-11-17T08:04:00+01:00',
      },
    );

    expect(plan.status).toBe('ready-for-approval');
    expect(plan.blockers).toEqual([]);
    expect(plan.updates).toEqual([
      expect.objectContaining({
        decisionId: 'ean-use-supplier',
        field: 'ean',
        expectedExistingValue: null,
        newValue: '5701234567899',
      }),
      expect.objectContaining({
        decisionId: 'images-use-supplier',
        field: 'images',
        expectedExistingValue: [],
        newValue: ['https://supplier.test/image.jpg'],
      }),
    ]);
    expect(plan.summary).toMatchObject({
      fieldChanges: 2,
      keptExisting: 1,
      protectedFields: 2,
    });
    expect(approval.planSnapshot.updates).toEqual(plan.updates);
  });
});

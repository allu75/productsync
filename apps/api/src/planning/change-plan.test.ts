import { describe, expect, it } from 'vitest';
import { recordConflictDecision } from '../conflicts/conflict-decision.js';
import { compareField } from '../conflicts/field-comparison.js';
import { buildChangePlan, type PendingFieldComparison } from './change-plan.js';

const destination = { productId: 20, variantId: null };
const review = compareField({
  field: 'weightGrams',
  existingValue: 200,
  supplierValue: 225,
  matchAssurance: 'safe',
});

function pending(comparison = review): PendingFieldComparison {
  return {
    candidateKey: 'supplier:wheel',
    sourceVariantIndex: 0,
    destination,
    comparison,
  };
}

function decision(
  comparison = review,
  action: 'keep-existing' | 'use-supplier' = 'use-supplier',
) {
  return recordConflictDecision(
    comparison,
    { action, note: 'Kontrolleret i ændringsoversigten.' },
    {
      decisionId: `decision-${action}`,
      importRunId: 'run-1',
      candidateKey: 'supplier:wheel',
      sourceVariantIndex: 0,
      destination,
      actorUserId: 'user-1',
      decidedAt: '2026-11-01T20:00:00+01:00',
    },
  );
}

function build(overrides: Partial<Parameters<typeof buildChangePlan>[0]> = {}) {
  return buildChangePlan({
    planId: 'plan-1',
    importRunId: 'run-1',
    createdAt: '2026-11-01T20:05:00+01:00',
    comparisons: [pending()],
    decisions: [decision()],
    creations: [],
    ...overrides,
  });
}

describe('buildChangePlan', () => {
  it('includes only an explicitly approved supplier value as an update', () => {
    const plan = build();

    expect(plan.status).toBe('ready-for-approval');
    expect(plan.updates).toEqual([
      expect.objectContaining({
        field: 'weightGrams',
        expectedExistingValue: 200,
        newValue: 225,
      }),
    ]);
    expect(plan.summary).toEqual(
      expect.objectContaining({ fieldChanges: 1, updatedProducts: 1 }),
    );
  });

  it('keeps an explicitly preserved value out of the update list', () => {
    const plan = build({ decisions: [decision(review, 'keep-existing')] });

    expect(plan.updates).toEqual([]);
    expect(plan.summary.keptExisting).toBe(1);
    expect(plan.status).toBe('ready-for-approval');
  });

  it('blocks the plan while a reviewable difference lacks a decision', () => {
    const plan = build({ decisions: [] });

    expect(plan.status).toBe('blocked');
    expect(plan.blockers).toEqual([
      expect.objectContaining({ code: 'DECISION_REQUIRED' }),
    ]);
  });

  it('counts protected, informational and unchanged fields without changing them', () => {
    const protectedField = compareField({
      field: 'salePrice',
      existingValue: 99,
      supplierValue: 89,
      matchAssurance: 'safe',
    });
    const informationalField = compareField({
      field: 'supplierStock',
      existingValue: 2,
      supplierValue: 5,
      matchAssurance: 'safe',
    });
    const unchangedField = compareField({
      field: 'description',
      existingValue: 'Samme',
      supplierValue: 'Samme',
      matchAssurance: 'safe',
    });
    const plan = build({
      comparisons: [
        pending(protectedField),
        pending(informationalField),
        pending(unchangedField),
      ],
      decisions: [],
    });

    expect(plan.status).toBe('ready-for-approval');
    expect(plan.updates).toEqual([]);
    expect(plan.summary).toEqual(
      expect.objectContaining({
        protectedFields: 1,
        informationalFields: 1,
        unchangedFields: 1,
      }),
    );
  });

  it('does not block on an earlier choice when the current field no longer needs a choice', () => {
    const currentUnchanged = compareField({
      field: 'weightGrams',
      existingValue: 225,
      supplierValue: 225,
      matchAssurance: 'safe',
    });
    const plan = build({ comparisons: [pending(currentUnchanged)] });

    expect(plan.status).toBe('ready-for-approval');
    expect(plan.blockers).toEqual([]);
    expect(plan.updates).toEqual([]);
    expect(plan.summary.unchangedFields).toBe(1);
  });

  it('blocks unresolved matching', () => {
    const unresolved = compareField({
      field: 'description',
      existingValue: 'A',
      supplierValue: 'B',
      matchAssurance: 'unresolved',
    });
    const plan = build({ comparisons: [pending(unresolved)], decisions: [] });

    expect(plan.blockers[0]).toEqual(
      expect.objectContaining({ code: 'UNRESOLVED_MATCH' }),
    );
  });

  it('rejects a decision made from an older comparison snapshot', () => {
    const newerComparison = compareField({
      field: 'weightGrams',
      existingValue: 201,
      supplierValue: 225,
      matchAssurance: 'safe',
    });
    const plan = build({ comparisons: [pending(newerComparison)] });

    expect(plan.blockers[0]).toEqual(
      expect.objectContaining({ code: 'DECISION_SNAPSHOT_MISMATCH' }),
    );
  });

  it('blocks duplicate and orphaned decisions', () => {
    const duplicate = { ...decision(), decisionId: 'decision-duplicate' };
    const orphan = {
      ...decision(),
      decisionId: 'decision-orphan',
      candidateKey: 'supplier:other',
    };
    const plan = build({ decisions: [decision(), duplicate, orphan] });

    expect(plan.blockers.map((blocker) => blocker.code)).toEqual([
      'DUPLICATE_DECISION',
      'ORPHAN_DECISION',
    ]);
  });

  it('marks planned new products as restrictive inactive drafts', () => {
    const plan = build({
      comparisons: [],
      decisions: [],
      ignoredVariantKeys: ['ignored:1', 'ignored:1'],
      creations: [
        {
          candidateKey: 'supplier:new-product',
          sourceVariantIndexes: [1, 2],
          variants: [
            {
              sourceVariantIndex: 1,
              supplierSku: 'SUPPLIER-NEW-BLUE',
              ean: '5701234567898',
              name: 'Nyt produkt, blå',
              attributes: [{ name: 'Farve', value: 'Blå' }],
              weightGrams: 780,
            },
            {
              sourceVariantIndex: 2,
              supplierSku: 'SUPPLIER-NEW-RED',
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
            reference: 'SUPPLIER-NEW',
            name: 'Nyt produkt',
            linkRewrite: 'nyt-produkt',
          },
        },
      ],
    });

    expect(plan.creations[0]).toEqual(
      expect.objectContaining({
        activation: 'inactive',
        visibility: 'none',
        availableForOrder: false,
      }),
    );
    expect(plan.summary).toEqual(
      expect.objectContaining({
        newProducts: 1,
        affectedVariants: 2,
        ignoredVariants: 1,
      }),
    );
  });
});

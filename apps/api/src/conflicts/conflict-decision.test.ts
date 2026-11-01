import { describe, expect, it } from 'vitest';
import { compareField, type FieldComparison } from './field-comparison.js';
import {
  ConflictDecisionNotAllowedError,
  conflictDecisionCommandSchema,
  recordConflictDecision,
} from './conflict-decision.js';

const context = {
  decisionId: 'conflict-decision-1',
  importRunId: 'run-1',
  candidateKey: 'group:G-1',
  sourceVariantIndex: 0,
  destination: { productId: 10, variantId: 101 },
  actorUserId: 'user-7',
  decidedAt: '2026-11-01T21:00:00+01:00',
};

function technicalComparison(): FieldComparison {
  return compareField({
    field: 'weightGrams',
    existingValue: 200,
    supplierValue: 250,
    matchAssurance: 'safe',
  });
}

describe('conflictDecisionCommandSchema', () => {
  it('accepts only the two explicit actions', () => {
    expect(
      conflictDecisionCommandSchema.safeParse({
        action: 'use-supplier',
        note: null,
      }).success,
    ).toBe(true);
    expect(
      conflictDecisionCommandSchema.safeParse({
        action: 'overwrite-anyway',
        note: null,
      }).success,
    ).toBe(false);
  });

  it('rejects forged audit fields and empty notes', () => {
    expect(
      conflictDecisionCommandSchema.safeParse({
        action: 'keep-existing',
        note: null,
        actorUserId: 'forged-user',
      }).success,
    ).toBe(false);
    expect(
      conflictDecisionCommandSchema.safeParse({
        action: 'keep-existing',
        note: ' ',
      }).success,
    ).toBe(false);
  });
});

describe('recordConflictDecision', () => {
  it('records use-supplier for a reviewable field', () => {
    expect(
      recordConflictDecision(
        technicalComparison(),
        { action: 'use-supplier', note: 'Vægten er kontrolleret.' },
        context,
      ),
    ).toMatchObject({
      ...context,
      field: 'weightGrams',
      action: 'use-supplier',
      selectedValue: 250,
      comparisonSnapshot: {
        existingValue: 200,
        supplierValue: 250,
        defaultAction: 'keep-existing',
      },
    });
  });

  it('records keep-existing with the original value', () => {
    expect(
      recordConflictDecision(
        technicalComparison(),
        { action: 'keep-existing', note: null },
        context,
      ),
    ).toMatchObject({ action: 'keep-existing', selectedValue: 200 });
  });

  it.each(['salePrice', 'categories', 'supplierStock'] as const)(
    'rejects use-supplier for protected or informational %s',
    (field) => {
      const comparison = compareField({
        field,
        existingValue: field === 'categories' ? ['2'] : 'old',
        supplierValue: field === 'categories' ? ['7'] : 'new',
        matchAssurance: 'safe',
      });
      expect(() =>
        recordConflictDecision(
          comparison,
          { action: 'use-supplier', note: null },
          context,
        ),
      ).toThrow(ConflictDecisionNotAllowedError);
    },
  );

  it('rejects use-supplier while matching is unresolved', () => {
    const comparison = compareField({
      field: 'weightGrams',
      existingValue: 200,
      supplierValue: 250,
      matchAssurance: 'unresolved',
    });
    expect(() =>
      recordConflictDecision(
        comparison,
        { action: 'use-supplier', note: null },
        context,
      ),
    ).toThrow('ikke tilladt');
  });

  it('keeps an immutable snapshot of the comparison', () => {
    const comparison = compareField({
      field: 'images',
      existingValue: [],
      supplierValue: ['supplier.jpg'],
      matchAssurance: 'safe',
    });
    const decision = recordConflictDecision(
      comparison,
      { action: 'use-supplier', note: null },
      context,
    );
    (comparison.supplierValue as string[])[0] = 'changed-later.jpg';
    expect(decision.selectedValue).toEqual(['supplier.jpg']);
    expect(decision.comparisonSnapshot.supplierValue).toEqual(['supplier.jpg']);
  });

  it('rejects invalid server-owned context', () => {
    expect(() =>
      recordConflictDecision(
        technicalComparison(),
        { action: 'keep-existing', note: null },
        { ...context, actorUserId: '', decidedAt: 'not-a-date' },
      ),
    ).toThrow();
  });
});

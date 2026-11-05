import { describe, expect, it } from 'vitest';
import type { NormalizedProductCandidate } from '../importing/normalized-candidate-builder.js';
import type { ManualMatchDecision } from '../matching/manual-match-decision.js';
import { buildConflictPreview } from './conflict-preview.js';

const candidate: NormalizedProductCandidate = {
  candidateKey: 'group:FAMILY-10',
  requiresManualGrouping: false,
  issues: [],
  product: {
    supplierProfileId: 'profile-1', importRunId: 'import-1',
    externalGroupReference: 'FAMILY-10', mainReference: null,
    name: null, brand: null, description: null, specifications: [], images: [],
    provenance: [],
    variants: [{
      sourceRecordIndex: 1, supplierSku: 'ITEM-10-BLUE',
      ean: '5701234567898', name: 'Protective gear, blue', attributes: [],
      description: null,
      dimensions: { depthMillimeters: null, widthMillimeters: null,
        heightMillimeters: null, weightGrams: 780,
        volumeCubicCentimeters: null },
      purchasePrice: { decimalAmount: '249.9500', currency: 'DKK',
        taxBasis: 'unknown' },
      suggestedRetailPrice: null, suggestedOfferPrice: null,
      supplierStock: { status: 'available', reportedQuantity: null,
        isMinimumQuantity: null, observedAt: null },
      images: [],
    }],
  },
};

const automaticMatchSnapshot = {
  candidateKey: candidate.candidateKey, sourceVariantIndex: 0,
  sourceRecordIndex: 1, status: 'unmatched' as const,
  reason: 'NO_IDENTIFIER_MATCH' as const, destination: null, candidates: [],
  normalizedIdentifiers: { ean: '5701234567898', sku: 'ITEM-10-BLUE',
    eanValidation: 'valid' as const },
};

function decision(
  action: ManualMatchDecision['action'],
): ManualMatchDecision {
  return {
    decisionId: `decision-${action}`, importRunId: 'import-1',
    candidateKey: candidate.candidateKey, sourceVariantIndex: 0,
    sourceRecordIndex: 1, actorUserId: 'user-1',
    decidedAt: '2026-11-05T18:00:00.000Z', action,
    destination: action === 'select-existing'
      ? { productId: 4, variantId: 17 }
      : null,
    note: null, automaticMatchSnapshot,
  };
}

describe('buildConflictPreview', () => {
  it('compares a manually confirmed destination using the field policy', () => {
    const result = buildConflictPreview({
      candidates: [candidate], decisions: [decision('select-existing')],
      destinations: [{ destination: { productId: 4, variantId: 17 },
        ean: null, purchasePrice: '249.950000', weightGrams: 700 }],
    });
    expect(result).toMatchObject({ comparisonCount: 4, reviewCount: 2,
      blockedCount: 0 });
    expect(result.items[0]).toMatchObject({ status: 'compare-existing' });
    expect(result.items[0]?.comparisons).toEqual([
      expect.objectContaining({ field: 'ean', outcome: 'explicit-approval' }),
      expect.objectContaining({ field: 'purchasePrice', outcome: 'unchanged' }),
      expect.objectContaining({ field: 'weightGrams', outcome: 'review' }),
      expect.objectContaining({ field: 'supplierStock', outcome: 'informational' }),
    ]);
  });

  it.each([
    ['create-new', 'create-new'],
    ['ignore', 'ignored'],
  ] as const)('keeps %s outside existing-product conflicts', (action, status) => {
    const result = buildConflictPreview({
      candidates: [candidate], decisions: [decision(action)], destinations: [],
    });
    expect(result.items[0]).toMatchObject({ status, comparisons: [] });
  });

  it('blocks progress when the selected destination cannot be reloaded', () => {
    const result = buildConflictPreview({
      candidates: [candidate], decisions: [decision('select-existing')],
      destinations: [],
    });
    expect(result).toMatchObject({ comparisonCount: 0, blockedCount: 1 });
    expect(result.items[0]?.status).toBe('destination-missing');
  });

  it('rejects a decision that no longer belongs to the supplier record', () => {
    const invalid = { ...decision('select-existing'), sourceRecordIndex: 99 };
    expect(() => buildConflictPreview({
      candidates: [candidate], decisions: [invalid], destinations: [],
    })).toThrow('stemmer ikke med leverandørposten');
  });
});

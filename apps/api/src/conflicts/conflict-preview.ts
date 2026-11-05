import type { ManualMatchDecision } from '../matching/manual-match-decision.js';
import type { NormalizedProductCandidate } from '../importing/normalized-candidate-builder.js';
import {
  compareFields,
  type ComparisonValue,
  type FieldComparison,
} from './field-comparison.js';

export type ConflictDestinationSnapshot = {
  destination: { productId: number; variantId: number | null };
  ean: string | null;
  purchasePrice: string | null;
  weightGrams: number | null;
};

export type ConflictPreviewItem = {
  decisionId: string;
  candidateKey: string;
  sourceVariantIndex: number;
  sourceRecordIndex: number;
  action: ManualMatchDecision['action'];
  destination: ManualMatchDecision['destination'];
  status: 'compare-existing' | 'create-new' | 'ignored' | 'destination-missing';
  comparisons: FieldComparison[];
};

export type ConflictPreview = {
  items: ConflictPreviewItem[];
  comparisonCount: number;
  reviewCount: number;
  blockedCount: number;
};

function destinationKey(destination: {
  productId: number;
  variantId: number | null;
}): string {
  return `${destination.productId}:${destination.variantId ?? 'product'}`;
}

function canonicalDecimal(value: string | null): string | null {
  if (value === null) return null;
  const match = /^(\d+)(?:\.(\d+))?$/.exec(value);
  if (!match) throw new Error(`Ugyldig decimalværdi i konfliktsnapshot: ${value}`);
  const fraction = (match[2] ?? '').replace(/0+$/, '');
  const integer = match[1];
  if (integer === undefined) {
    throw new Error(`Ugyldig decimalværdi i konfliktsnapshot: ${value}`);
  }
  return fraction.length === 0 ? integer : `${integer}.${fraction}`;
}

function supplierStockValue(
  candidate: NormalizedProductCandidate,
  sourceVariantIndex: number,
): ComparisonValue {
  const stock = candidate.product.variants[sourceVariantIndex]?.supplierStock;
  if (!stock) return null;
  return {
    status: stock.status,
    reportedQuantity: stock.reportedQuantity,
  };
}

export function buildConflictPreview(input: {
  candidates: NormalizedProductCandidate[];
  decisions: ManualMatchDecision[];
  destinations: ConflictDestinationSnapshot[];
}): ConflictPreview {
  const candidates = new Map(
    input.candidates.map((candidate) => [candidate.candidateKey, candidate]),
  );
  const destinations = new Map(
    input.destinations.map((snapshot) => [
      destinationKey(snapshot.destination),
      snapshot,
    ]),
  );

  const items = input.decisions.map((decision): ConflictPreviewItem => {
    const candidate = candidates.get(decision.candidateKey);
    const variant = candidate?.product.variants[decision.sourceVariantIndex];
    if (!candidate || !variant) {
      throw new Error(
        `Matchbeslutningen ${decision.decisionId} henviser til en ukendt leverandørvariant.`,
      );
    }
    if (variant.sourceRecordIndex !== decision.sourceRecordIndex) {
      throw new Error(
        `Matchbeslutningen ${decision.decisionId} stemmer ikke med leverandørposten.`,
      );
    }

    const base = {
      decisionId: decision.decisionId,
      candidateKey: decision.candidateKey,
      sourceVariantIndex: decision.sourceVariantIndex,
      sourceRecordIndex: decision.sourceRecordIndex,
      action: decision.action,
      destination: decision.destination,
    };

    if (decision.action === 'ignore') {
      return { ...base, status: 'ignored', comparisons: [] };
    }
    if (decision.action === 'create-new') {
      return { ...base, status: 'create-new', comparisons: [] };
    }

    if (decision.destination === null) {
      throw new Error(
        `Matchbeslutningen ${decision.decisionId} mangler sin valgte destination.`,
      );
    }

    const snapshot = destinations.get(destinationKey(decision.destination));
    if (!snapshot) {
      return { ...base, status: 'destination-missing', comparisons: [] };
    }

    const comparisons = compareFields([
      {
        field: 'ean',
        existingValue: snapshot.ean,
        supplierValue: variant.ean,
        matchAssurance: 'manual-confirmed',
      },
      {
        field: 'purchasePrice',
        existingValue: canonicalDecimal(snapshot.purchasePrice),
        supplierValue: canonicalDecimal(
          variant.purchasePrice?.decimalAmount ?? null,
        ),
        matchAssurance: 'manual-confirmed',
      },
      {
        field: 'weightGrams',
        existingValue: snapshot.weightGrams,
        supplierValue: variant.dimensions.weightGrams,
        matchAssurance: 'manual-confirmed',
      },
      {
        field: 'supplierStock',
        existingValue: null,
        supplierValue: supplierStockValue(candidate, decision.sourceVariantIndex),
        matchAssurance: 'manual-confirmed',
      },
    ]);

    return { ...base, status: 'compare-existing', comparisons };
  });

  const comparisons = items.flatMap((item) => item.comparisons);
  return {
    items,
    comparisonCount: comparisons.length,
    reviewCount: comparisons.filter((comparison) =>
      ['review', 'explicit-approval'].includes(comparison.outcome),
    ).length,
    blockedCount:
      items.filter((item) => item.status === 'destination-missing').length +
      comparisons.filter((comparison) => comparison.outcome === 'blocked').length,
  };
}

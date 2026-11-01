import type { NormalizedProductCandidate } from '../importing/normalized-candidate-builder.js';
import { normalizeEan, normalizeSku } from './identifiers.js';

export type MatchTargetVariant = {
  productId: number;
  variantId: number | null;
  ean: string | null;
  sku: string | null;
};

export type VariantMatchStatus =
  'safe-ean' | 'safe-sku' | 'ambiguous' | 'unmatched';

export type MatchReason =
  | 'EAN_UNIQUE'
  | 'SKU_UNIQUE'
  | 'EAN_INVALID'
  | 'EAN_DUPLICATE'
  | 'SKU_DUPLICATE'
  | 'IDENTIFIERS_CONFLICT'
  | 'NO_IDENTIFIER_MATCH';

export type VariantMatchResult = {
  candidateKey: string;
  sourceVariantIndex: number;
  sourceRecordIndex: number;
  status: VariantMatchStatus;
  reason: MatchReason;
  destination: MatchTargetVariant | null;
  candidates: MatchTargetVariant[];
  normalizedIdentifiers: {
    ean: string | null;
    sku: string | null;
    eanValidation:
      'valid' | 'missing' | 'invalid-format' | 'invalid-check-digit';
  };
};

function targetKey(target: MatchTargetVariant): string {
  return `${target.productId}:${target.variantId ?? 0}`;
}

function uniqueTargets(
  first: MatchTargetVariant[],
  second: MatchTargetVariant[],
): MatchTargetVariant[] {
  return [
    ...new Map(
      [...first, ...second].map((target) => [targetKey(target), target]),
    ).values(),
  ];
}

export function matchCandidateVariants(
  candidate: NormalizedProductCandidate,
  targets: MatchTargetVariant[],
): VariantMatchResult[] {
  const normalizedTargets = targets.map((target) => ({
    target,
    ean: normalizeEan(target.ean),
    sku: normalizeSku(target.sku),
  }));

  return candidate.product.variants.map((variant, sourceVariantIndex) => {
    const ean = normalizeEan(variant.ean);
    const sku = normalizeSku(variant.supplierSku);
    const eanMatches = ean.usable
      ? normalizedTargets
          .filter((entry) => entry.ean.usable && entry.ean.value === ean.value)
          .map((entry) => entry.target)
      : [];
    const skuMatches =
      sku === null
        ? []
        : normalizedTargets
            .filter((entry) => entry.sku === sku)
            .map((entry) => entry.target);
    const candidates = uniqueTargets(eanMatches, skuMatches);
    const base = {
      candidateKey: candidate.candidateKey,
      sourceVariantIndex,
      sourceRecordIndex: variant.sourceRecordIndex,
      candidates,
      normalizedIdentifiers: {
        ean: ean.value,
        sku,
        eanValidation: ean.usable ? ('valid' as const) : ean.reason,
      },
    };

    if (eanMatches.length > 1) {
      return {
        ...base,
        status: 'ambiguous',
        reason: 'EAN_DUPLICATE',
        destination: null,
      };
    }
    if (skuMatches.length > 1) {
      return {
        ...base,
        status: 'ambiguous',
        reason: 'SKU_DUPLICATE',
        destination: null,
      };
    }
    if (
      eanMatches.length === 1 &&
      skuMatches.length === 1 &&
      targetKey(eanMatches[0]!) !== targetKey(skuMatches[0]!)
    ) {
      return {
        ...base,
        status: 'ambiguous',
        reason: 'IDENTIFIERS_CONFLICT',
        destination: null,
      };
    }
    if (eanMatches.length === 1) {
      return {
        ...base,
        status: 'safe-ean',
        reason: 'EAN_UNIQUE',
        destination: eanMatches[0]!,
      };
    }
    if (skuMatches.length === 1) {
      return {
        ...base,
        status: 'safe-sku',
        reason: 'SKU_UNIQUE',
        destination: skuMatches[0]!,
      };
    }

    return {
      ...base,
      status: 'unmatched',
      reason:
        variant.ean !== null && !ean.usable
          ? 'EAN_INVALID'
          : 'NO_IDENTIFIER_MATCH',
      destination: null,
    };
  });
}

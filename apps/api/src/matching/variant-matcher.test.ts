import { describe, expect, it } from 'vitest';
import type { NormalizedProductCandidate } from '../importing/normalized-candidate-builder.js';
import {
  matchCandidateVariants,
  type MatchTargetVariant,
} from './variant-matcher.js';

function candidate(
  variants: Array<{ ean: string | null; supplierSku: string | null }>,
): NormalizedProductCandidate {
  return {
    candidateKey: 'group:G-1',
    requiresManualGrouping: false,
    issues: [],
    product: {
      supplierProfileId: 'supplier-1',
      importRunId: 'run-1',
      externalGroupReference: 'G-1',
      mainReference: null,
      name: 'Test',
      brand: null,
      description: null,
      specifications: [],
      images: [],
      provenance: [],
      variants: variants.map((variant, index) => ({
        sourceRecordIndex: index,
        ...variant,
        name: null,
        attributes: [],
        description: null,
        dimensions: {
          depthMillimeters: null,
          widthMillimeters: null,
          heightMillimeters: null,
          weightGrams: null,
          volumeCubicCentimeters: null,
        },
        purchasePrice: null,
        suggestedRetailPrice: null,
        suggestedOfferPrice: null,
        supplierStock: null,
        images: [],
      })),
    },
  };
}

const targets: MatchTargetVariant[] = [
  { productId: 10, variantId: 101, ean: '5701234567899', sku: 'SKU-A' },
  { productId: 10, variantId: 102, ean: '5012345678900', sku: 'SKU-B' },
];

describe('matchCandidateVariants', () => {
  it('prioritizes a unique EAN and records the destination', () => {
    const [result] = matchCandidateVariants(
      candidate([{ ean: '5701234567899', supplierSku: 'SKU-A' }]),
      targets,
    );
    expect(result).toMatchObject({
      status: 'safe-ean',
      reason: 'EAN_UNIQUE',
      destination: { variantId: 101 },
    });
  });

  it('uses a unique SKU when EAN is missing, invalid or has no match', () => {
    const results = matchCandidateVariants(
      candidate([
        { ean: null, supplierSku: 'SKU-B' },
        { ean: 'invalid', supplierSku: 'SKU-B' },
        { ean: '4006381333931', supplierSku: 'SKU-B' },
      ]),
      targets,
    );
    expect(results.map((result) => result.status)).toEqual([
      'safe-sku',
      'safe-sku',
      'safe-sku',
    ]);
    expect(results[1]!.normalizedIdentifiers.eanValidation).toBe(
      'invalid-format',
    );
  });

  it('marks conflicting identifiers as ambiguous', () => {
    const [result] = matchCandidateVariants(
      candidate([{ ean: '5701234567899', supplierSku: 'SKU-B' }]),
      targets,
    );
    expect(result).toMatchObject({
      status: 'ambiguous',
      reason: 'IDENTIFIERS_CONFLICT',
      destination: null,
    });
    expect(result!.candidates).toHaveLength(2);
  });

  it.each([
    [
      'EAN_DUPLICATE',
      {
        productId: 20,
        variantId: 201,
        ean: '5701234567899',
        sku: 'SKU-A',
      },
    ],
    [
      'SKU_DUPLICATE',
      { productId: 20, variantId: 201, ean: null, sku: 'SKU-A' },
    ],
  ] as const)('marks duplicate identifiers as %s', (reason, duplicate) => {
    const [result] = matchCandidateVariants(
      candidate([{ ean: '5701234567899', supplierSku: 'SKU-A' }]),
      [...targets, duplicate],
    );
    expect(result).toMatchObject({ status: 'ambiguous', reason });
  });

  it('keeps match results independent for each source variant', () => {
    const results = matchCandidateVariants(
      candidate([
        { ean: '5701234567899', supplierSku: 'SKU-A' },
        { ean: null, supplierSku: 'UNKNOWN' },
      ]),
      targets,
    );
    expect(results.map((result) => result.status)).toEqual([
      'safe-ean',
      'unmatched',
    ]);
  });

  it('does not match SKUs case-insensitively', () => {
    const [result] = matchCandidateVariants(
      candidate([{ ean: null, supplierSku: 'sku-a' }]),
      targets,
    );
    expect(result!.status).toBe('unmatched');
  });
});

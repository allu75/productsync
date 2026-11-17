import { describe, expect, it } from 'vitest';
import { matchCandidateVariants } from '../matching/variant-matcher.js';
import type { NormalizedProductCandidate } from '../importing/normalized-candidate-builder.js';
import { buildFinalUsabilityCsv } from './final-usability-fixture.js';

describe('final usability fixture', () => {
  it('combines identifiers from different targets into an ambiguous row', () => {
    const targets = [
      { productId: 1, variantId: null, ean: '5701234567899', sku: 'FIRST' },
      { productId: 2, variantId: 20, ean: null, sku: 'SECOND' },
    ];
    const fixture = buildFinalUsabilityCsv(targets);
    const candidate = {
      candidateKey: 'usability:ambiguous',
      product: {
        variants: [
          {
            sourceRecordIndex: 0,
            ean: '5701234567899',
            supplierSku: 'SECOND',
          },
        ],
      },
    } as NormalizedProductCandidate;

    expect(matchCandidateVariants(candidate, targets)[0]).toMatchObject({
      status: 'ambiguous',
      reason: 'IDENTIFIERS_CONFLICT',
    });
    expect(fixture.content).toContain('USABILITY-NEW');
  });
});

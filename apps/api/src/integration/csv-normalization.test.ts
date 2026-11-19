import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { parseCsvSource } from '../importing/csv-parser.js';
import type { SupplierMappingProfile } from '../importing/mapping-profile.js';
import { createMappingPreview } from '../importing/mapping-preview.js';
import { buildNormalizedProductCandidates } from '../importing/normalized-candidate-builder.js';

const profile: SupplierMappingProfile = {
  profileId: 'alternate-supplier-csv',
  name: 'Alternate supplier CSV',
  source: { format: 'csv', delimiter: 'semicolon' },
  groupingSourceField: 'parent_code',
  mappings: [
    {
      sourceField: 'parent_code',
      target: { kind: 'field', field: 'group.externalGroupReference' },
      transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
    },
    {
      sourceField: 'item_code',
      target: { kind: 'field', field: 'variant.supplierSku' },
      transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
    },
    {
      sourceField: 'barcode',
      target: { kind: 'field', field: 'variant.ean' },
      transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
    },
    {
      sourceField: 'title',
      target: { kind: 'field', field: 'variant.name' },
      transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
    },
    {
      sourceField: 'colour',
      target: {
        kind: 'named-value',
        field: 'variant.attribute',
        name: 'Farve',
        unit: null,
      },
      transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
    },
    {
      sourceField: 'size',
      target: {
        kind: 'named-value',
        field: 'variant.attribute',
        name: 'Størrelse',
        unit: null,
      },
      transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
    },
    {
      sourceField: 'cost_dkk',
      target: {
        kind: 'money',
        field: 'variant.purchasePrice',
        currency: 'DKK',
        taxBasis: 'unknown',
      },
      transformations: [{ kind: 'parse-decimal', decimalSeparator: 'comma' }],
    },
    {
      sourceField: 'stock_status',
      target: { kind: 'field', field: 'variant.supplierStock.status' },
      transformations: [
        { kind: 'trim' },
        {
          kind: 'map-stock-status',
          caseSensitive: false,
          values: [
            { sourceValue: 'available', targetStatus: 'available' },
            { sourceValue: 'limited', targetStatus: 'limited' },
          ],
        },
      ],
    },
    {
      sourceField: 'weight_grams',
      target: { kind: 'field', field: 'variant.dimensions.weightGrams' },
      transformations: [{ kind: 'parse-integer' }],
    },
  ],
};

function fixture() {
  return readFileSync(
    new URL('../../../../samples/csv/alternate-supplier.csv', import.meta.url),
    'utf8',
  );
}

describe('CSV normalization integration', () => {
  it('maps a quoted semicolon fixture and preserves transformation provenance', () => {
    const document = parseCsvSource({
      sourceName: 'alternate-supplier.csv',
      delimiter: 'semicolon',
      content: fixture(),
    });
    const preview = createMappingPreview(document, profile);

    expect(preview).toMatchObject({
      success: true,
      recordCount: 2,
      fieldErrorCount: 0,
    });
    if (!preview.success) {
      throw new Error('CSV-profilen skulle passe til testfilen.');
    }

    const result = buildNormalizedProductCandidates(
      preview,
      profile,
      'csv-integration-import-1',
    );

    expect(result).toMatchObject({
      candidateCount: 1,
      issueCount: 0,
      candidates: [
        {
          candidateKey: 'group:FAMILY-10',
          product: {
            externalGroupReference: 'FAMILY-10',
            variants: [
              {
                supplierSku: 'ITEM-10-BLUE',
                ean: '5701234567898',
                name: 'Protective gear, blue',
                attributes: [
                  { name: 'Farve', value: 'Blue', unit: null },
                  { name: 'Størrelse', value: 'M', unit: null },
                ],
                purchasePrice: {
                  decimalAmount: '249.95',
                  currency: 'DKK',
                  taxBasis: 'unknown',
                },
                supplierStock: { status: 'available' },
                dimensions: { weightGrams: 780 },
              },
              {
                supplierSku: 'ITEM-10-RED',
                ean: null,
                name: 'Protective gear, red',
                supplierStock: { status: 'limited' },
                dimensions: { weightGrams: 0 },
              },
            ],
          },
        },
      ],
    });
    expect(result.candidates[0]?.product.provenance).toContainEqual(
      expect.objectContaining({
        fieldPath: 'variants.0.purchasePrice',
        sourceField: 'cost_dkk',
        rawValue: '249,95',
        transformation: 'parse-decimal',
      }),
    );
  });
});

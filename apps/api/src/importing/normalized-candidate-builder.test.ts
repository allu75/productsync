import { describe, expect, it } from 'vitest';

import { parseCsvSource } from './csv-parser.js';
import type { SupplierMappingProfile } from './mapping-profile.js';
import { createMappingPreview } from './mapping-preview.js';
import { buildNormalizedProductCandidates } from './normalized-candidate-builder.js';

function createGroupedProfile(): SupplierMappingProfile {
  return {
    profileId: 'supplier-1',
    name: 'Supplier one',
    source: { format: 'csv', delimiter: 'semicolon' },
    groupingSourceField: 'group_code',
    mappings: [
      {
        sourceField: 'group_code',
        target: { kind: 'field', field: 'group.externalGroupReference' },
        transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
      },
      {
        sourceField: 'product_name',
        target: { kind: 'field', field: 'group.name' },
        transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
      },
      {
        sourceField: 'sku',
        target: { kind: 'field', field: 'variant.supplierSku' },
        transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
      },
      {
        sourceField: 'color',
        target: {
          kind: 'named-value',
          field: 'variant.attribute',
          name: 'Farve',
          unit: null,
        },
        transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
      },
      {
        sourceField: 'cost',
        target: {
          kind: 'money',
          field: 'variant.purchasePrice',
          currency: 'DKK',
          taxBasis: 'exclusive',
        },
        transformations: [{ kind: 'parse-decimal', decimalSeparator: 'comma' }],
      },
      {
        sourceField: 'stock_status',
        target: { kind: 'field', field: 'variant.supplierStock.status' },
        transformations: [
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
        sourceField: 'stock_count',
        target: {
          kind: 'field',
          field: 'variant.supplierStock.reportedQuantity',
        },
        transformations: [{ kind: 'parse-integer' }],
      },
      {
        sourceField: 'width_cm',
        target: {
          kind: 'field',
          field: 'variant.dimensions.widthMillimeters',
        },
        transformations: [
          { kind: 'parse-decimal', decimalSeparator: 'comma' },
          { kind: 'length-to-millimeters', sourceUnit: 'centimeter' },
        ],
      },
    ],
  };
}

function createPreview(content: string, profile: SupplierMappingProfile) {
  const document = parseCsvSource({
    sourceName: 'supplier.csv',
    delimiter: 'semicolon',
    content,
  });
  const preview = createMappingPreview(document, profile);
  if (!preview.success) {
    throw new Error('Testprofilen skulle være gyldig.');
  }
  return preview;
}

describe('buildNormalizedProductCandidates', () => {
  it('groups rows into one product with normalized variants and provenance', () => {
    const profile = createGroupedProfile();
    const preview = createPreview(
      [
        'group_code;product_name;sku;color;cost;stock_status;stock_count;width_cm',
        'FAMILY-10;Protective gear;ITEM-BLUE;Blue;249,95;available;20;11,5',
        'FAMILY-10;Protective gear;ITEM-RED;Red;249,95;limited;3;12',
      ].join('\n'),
      profile,
    );

    const result = buildNormalizedProductCandidates(
      preview,
      profile,
      'import-1',
    );

    expect(result).toMatchObject({
      candidateCount: 1,
      issueCount: 0,
      candidates: [
        {
          candidateKey: 'group:FAMILY-10',
          requiresManualGrouping: false,
          issues: [],
          product: {
            supplierProfileId: 'supplier-1',
            importRunId: 'import-1',
            externalGroupReference: 'FAMILY-10',
            name: 'Protective gear',
            variants: [
              {
                supplierSku: 'ITEM-BLUE',
                attributes: [{ name: 'Farve', value: 'Blue', unit: null }],
                dimensions: { widthMillimeters: 115 },
                purchasePrice: {
                  decimalAmount: '249.95',
                  currency: 'DKK',
                  taxBasis: 'exclusive',
                },
                supplierStock: {
                  status: 'available',
                  reportedQuantity: 20,
                },
              },
              {
                supplierSku: 'ITEM-RED',
                attributes: [{ name: 'Farve', value: 'Red', unit: null }],
                dimensions: { widthMillimeters: 120 },
                supplierStock: {
                  status: 'limited',
                  reportedQuantity: 3,
                },
              },
            ],
          },
        },
      ],
    });
    expect(result.candidates[0]?.product.provenance).toContainEqual(
      expect.objectContaining({
        fieldPath: 'variants.0.purchasePrice',
        sourceField: 'cost',
        rawValue: '249,95',
        transformation: 'parse-decimal',
      }),
    );
  });

  it('keeps records separate and marks manual grouping when no grouping field is selected', () => {
    const profile: SupplierMappingProfile = {
      profileId: 'manual-profile',
      name: 'Manual grouping',
      source: { format: 'csv', delimiter: 'semicolon' },
      groupingSourceField: null,
      mappings: [
        {
          sourceField: 'sku',
          target: { kind: 'field', field: 'variant.supplierSku' },
          transformations: [],
        },
      ],
    };
    const preview = createPreview('sku\nA\nB', profile);

    const result = buildNormalizedProductCandidates(
      preview,
      profile,
      'import-2',
    );

    expect(result).toMatchObject({
      candidateCount: 2,
      issueCount: 2,
      candidates: [
        {
          candidateKey: 'record:0',
          requiresManualGrouping: true,
          issues: [{ code: 'GROUPING_VALUE_MISSING' }],
        },
        {
          candidateKey: 'record:1',
          requiresManualGrouping: true,
          issues: [{ code: 'GROUPING_VALUE_MISSING' }],
        },
      ],
    });
  });

  it('reports conflicting group values instead of silently overwriting them', () => {
    const profile = createGroupedProfile();
    const preview = createPreview(
      [
        'group_code;product_name;sku;color;cost;stock_status;stock_count;width_cm',
        'FAMILY-10;First name;A;Blue;10,00;available;1;10',
        'FAMILY-10;Second name;B;Red;10,00;available;1;10',
      ].join('\n'),
      profile,
    );

    const result = buildNormalizedProductCandidates(
      preview,
      profile,
      'import-3',
    );

    expect(result.issueCount).toBe(1);
    expect(result.candidates[0]).toMatchObject({
      product: { name: 'First name' },
      issues: [
        {
          code: 'GROUP_FIELD_CONFLICT',
          sourceRecordIndex: 1,
          targetField: 'group.name',
        },
      ],
    });
  });

  it('retains other data when one mapped field fails', () => {
    const profile = createGroupedProfile();
    const preview = createPreview(
      [
        'group_code;product_name;sku;color;cost;stock_status;stock_count;width_cm',
        'FAMILY-10;Protective gear;A;Blue;invalid;available;1;10',
      ].join('\n'),
      profile,
    );

    const result = buildNormalizedProductCandidates(
      preview,
      profile,
      'import-4',
    );

    expect(result.candidates[0]).toMatchObject({
      product: {
        name: 'Protective gear',
        variants: [{ supplierSku: 'A', purchasePrice: null }],
      },
      issues: [
        {
          code: 'MAPPING_FIELD_ERROR',
          sourceField: 'cost',
          targetField: 'variant.purchasePrice',
        },
      ],
    });
  });
});

import { describe, expect, it } from 'vitest';

import {
  mappingTransformationSchema,
  supplierMappingProfileSchema,
  validateMappingProfileAgainstSource,
  type SupplierMappingProfile,
} from './mapping-profile.js';

function createCsvProfile(
  overrides: Partial<SupplierMappingProfile> = {},
): SupplierMappingProfile {
  return {
    profileId: 'supplier-1',
    name: 'Alternate supplier',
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
        sourceField: 'cost_dkk',
        target: {
          kind: 'money',
          field: 'variant.purchasePrice',
          currency: 'DKK',
          taxBasis: 'exclusive',
        },
        transformations: [
          { kind: 'trim' },
          { kind: 'empty-to-null' },
          { kind: 'parse-decimal', decimalSeparator: 'comma' },
        ],
      },
    ],
    ...overrides,
  };
}

describe('supplierMappingProfileSchema', () => {
  it('accepts a bounded CSV mapping profile', () => {
    expect(
      supplierMappingProfileSchema.parse(createCsvProfile()),
    ).toMatchObject({
      source: { format: 'csv', delimiter: 'semicolon' },
      groupingSourceField: 'parent_code',
    });
  });

  it('accepts named XML specifications with an explicit unit', () => {
    const profile = supplierMappingProfileSchema.parse({
      profileId: 'supplier-xml',
      name: 'XML supplier',
      source: { format: 'xml', recordPath: 'data.product' },
      groupingSourceField: null,
      mappings: [
        {
          sourceField: 'dimensions.weight',
          target: {
            kind: 'named-value',
            field: 'group.specification',
            name: 'Pakkens vægt',
            unit: 'g',
          },
          transformations: [{ kind: 'trim' }],
        },
      ],
    });

    expect(profile.mappings[0]?.target).toMatchObject({
      kind: 'named-value',
      name: 'Pakkens vægt',
      unit: 'g',
    });
  });

  it('rejects duplicate stock values according to case sensitivity', () => {
    expect(
      mappingTransformationSchema.safeParse({
        kind: 'map-stock-status',
        caseSensitive: false,
        values: [
          { sourceValue: 'Available', targetStatus: 'available' },
          { sourceValue: 'available', targetStatus: 'limited' },
        ],
      }).success,
    ).toBe(false);
  });
});

describe('validateMappingProfileAgainstSource', () => {
  const csvSource = {
    format: 'csv' as const,
    discoveredFields: ['parent_code', 'item_code', 'cost_dkk'],
  };

  it('accepts mappings and grouping fields present in the source', () => {
    expect(
      validateMappingProfileAgainstSource(createCsvProfile(), csvSource),
    ).toEqual({ valid: true, issues: [] });
  });

  it('reports source format, grouping field and mapped field mismatches', () => {
    const profile = createCsvProfile({
      source: { format: 'xml', recordPath: 'data.product' },
      groupingSourceField: 'missing_group',
      mappings: [
        {
          sourceField: 'missing_sku',
          target: { kind: 'field', field: 'variant.supplierSku' },
          transformations: [],
        },
      ],
    });

    expect(validateMappingProfileAgainstSource(profile, csvSource)).toEqual({
      valid: false,
      issues: [
        expect.objectContaining({ code: 'SOURCE_FORMAT_MISMATCH' }),
        expect.objectContaining({ code: 'GROUPING_SOURCE_FIELD_UNKNOWN' }),
        expect.objectContaining({ code: 'GROUPING_MAPPING_REQUIRED' }),
        expect.objectContaining({ code: 'MAPPING_SOURCE_FIELD_UNKNOWN' }),
      ],
    });
  });

  it('requires the grouping field to map to the external group reference', () => {
    const profile = createCsvProfile({
      mappings: [
        {
          sourceField: 'item_code',
          target: { kind: 'field', field: 'variant.supplierSku' },
          transformations: [],
        },
      ],
    });

    expect(validateMappingProfileAgainstSource(profile, csvSource)).toEqual({
      valid: false,
      issues: [expect.objectContaining({ code: 'GROUPING_MAPPING_REQUIRED' })],
    });
  });

  it('rejects two mappings to the same simple target', () => {
    const profile = createCsvProfile({
      groupingSourceField: null,
      mappings: [
        {
          sourceField: 'item_code',
          target: { kind: 'field', field: 'variant.supplierSku' },
          transformations: [],
        },
        {
          sourceField: 'parent_code',
          target: { kind: 'field', field: 'variant.supplierSku' },
          transformations: [],
        },
      ],
    });

    expect(validateMappingProfileAgainstSource(profile, csvSource)).toEqual({
      valid: false,
      issues: [expect.objectContaining({ code: 'MAPPING_TARGET_DUPLICATE' })],
    });
  });

  it('treats named targets with the same normalized name as duplicates', () => {
    const profile = createCsvProfile({
      groupingSourceField: null,
      mappings: [
        {
          sourceField: 'item_code',
          target: {
            kind: 'named-value',
            field: 'variant.attribute',
            name: 'Farve',
            unit: null,
          },
          transformations: [],
        },
        {
          sourceField: 'parent_code',
          target: {
            kind: 'named-value',
            field: 'variant.attribute',
            name: 'farve',
            unit: null,
          },
          transformations: [],
        },
      ],
    });

    expect(validateMappingProfileAgainstSource(profile, csvSource)).toEqual({
      valid: false,
      issues: [expect.objectContaining({ code: 'MAPPING_TARGET_DUPLICATE' })],
    });
  });
});

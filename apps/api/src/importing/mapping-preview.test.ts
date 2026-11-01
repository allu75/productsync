import { describe, expect, it } from 'vitest';

import { parseCsvSource } from './csv-parser.js';
import type { SupplierMappingProfile } from './mapping-profile.js';
import { createMappingPreview } from './mapping-preview.js';
import { parseXmlSource } from './xml-parser.js';

describe('createMappingPreview', () => {
  it('previews CSV values with grouping, targets and transformation traces', () => {
    const document = parseCsvSource({
      sourceName: 'supplier.csv',
      delimiter: 'semicolon',
      content: 'parent_code;item_code;cost_dkk\nFAMILY-10; ITEM-1 ;249,95',
    });
    const profile: SupplierMappingProfile = {
      profileId: 'csv-profile',
      name: 'CSV supplier',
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
            { kind: 'parse-decimal', decimalSeparator: 'comma' },
          ],
        },
      ],
    };

    const preview = createMappingPreview(document, profile);

    expect(preview).toMatchObject({
      success: true,
      sourceName: 'supplier.csv',
      recordCount: 1,
      fieldErrorCount: 0,
      records: [
        {
          sourceRecordIndex: 0,
          location: { kind: 'csv-row', rowNumber: 2 },
          groupingRawValue: 'FAMILY-10',
          status: 'ready',
          fields: [
            {
              sourceField: 'parent_code',
              rawValue: 'FAMILY-10',
              result: { success: true, value: 'FAMILY-10' },
            },
            {
              sourceField: 'item_code',
              rawValue: ' ITEM-1 ',
              result: { success: true, value: 'ITEM-1' },
            },
            {
              sourceField: 'cost_dkk',
              rawValue: '249,95',
              result: { success: true, value: '249.95' },
            },
          ],
        },
      ],
    });
  });

  it('uses the same preview flow for XML fields and unit conversion', () => {
    const document = parseXmlSource({
      sourceName: 'supplier.xml',
      recordPath: 'data.product',
      content:
        '<data><product><group>FAMILY-10</group><weight>0.78</weight></product></data>',
    });
    const profile: SupplierMappingProfile = {
      profileId: 'xml-profile',
      name: 'XML supplier',
      source: { format: 'xml', recordPath: 'data.product' },
      groupingSourceField: 'group',
      mappings: [
        {
          sourceField: 'group',
          target: { kind: 'field', field: 'group.externalGroupReference' },
          transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
        },
        {
          sourceField: 'weight',
          target: {
            kind: 'field',
            field: 'variant.dimensions.weightGrams',
          },
          transformations: [
            { kind: 'parse-decimal', decimalSeparator: 'dot' },
            { kind: 'weight-to-grams', sourceUnit: 'kilogram' },
          ],
        },
      ],
    };

    expect(createMappingPreview(document, profile)).toMatchObject({
      success: true,
      recordCount: 1,
      fieldErrorCount: 0,
      records: [
        {
          location: {
            kind: 'xml-element',
            elementPath: 'data.product',
            occurrence: 1,
          },
          groupingRawValue: 'FAMILY-10',
          fields: [
            {
              rawValue: 'FAMILY-10',
              result: { success: true, value: 'FAMILY-10' },
            },
            {
              rawValue: '0.78',
              result: { success: true, value: 780 },
            },
          ],
        },
      ],
    });
  });

  it('isolates a field error and continues previewing later records', () => {
    const document = parseCsvSource({
      sourceName: 'prices.csv',
      delimiter: 'semicolon',
      content: 'sku;price\nA;invalid\nB;10,50',
    });
    const profile: SupplierMappingProfile = {
      profileId: 'price-profile',
      name: 'Price supplier',
      source: { format: 'csv', delimiter: 'semicolon' },
      groupingSourceField: null,
      mappings: [
        {
          sourceField: 'price',
          target: {
            kind: 'money',
            field: 'variant.purchasePrice',
            currency: 'DKK',
            taxBasis: 'unknown',
          },
          transformations: [
            { kind: 'parse-decimal', decimalSeparator: 'comma' },
          ],
        },
      ],
    };

    const preview = createMappingPreview(document, profile);

    expect(preview).toMatchObject({
      success: true,
      recordCount: 2,
      fieldErrorCount: 1,
      records: [
        {
          status: 'has-errors',
          fields: [
            {
              result: {
                success: false,
                error: {
                  code: 'DECIMAL_INVALID',
                  sourceRecordIndex: 0,
                  sourceField: 'price',
                },
              },
            },
          ],
        },
        {
          status: 'ready',
          fields: [{ result: { success: true, value: '10.50' } }],
        },
      ],
    });
  });

  it('stops preview when the profile does not match the source', () => {
    const document = parseCsvSource({
      sourceName: 'supplier.csv',
      delimiter: 'semicolon',
      content: 'sku\nA',
    });
    const profile: SupplierMappingProfile = {
      profileId: 'invalid-profile',
      name: 'Invalid profile',
      source: { format: 'xml', recordPath: 'data.product' },
      groupingSourceField: 'missing_group',
      mappings: [
        {
          sourceField: 'missing_field',
          target: { kind: 'field', field: 'variant.supplierSku' },
          transformations: [],
        },
      ],
    };

    expect(createMappingPreview(document, profile)).toEqual({
      success: false,
      profileIssues: [
        expect.objectContaining({ code: 'SOURCE_FORMAT_MISMATCH' }),
        expect.objectContaining({ code: 'GROUPING_SOURCE_FIELD_UNKNOWN' }),
        expect.objectContaining({ code: 'GROUPING_MAPPING_REQUIRED' }),
        expect.objectContaining({ code: 'MAPPING_SOURCE_FIELD_UNKNOWN' }),
      ],
    });
  });
});

import { describe, expect, it } from 'vitest';
import { parsedSourceDocumentSchema } from './source-document.js';

describe('parsed source document contract', () => {
  it('represents a CSV row without supplier-specific field names', () => {
    const result = parsedSourceDocumentSchema.parse({
      format: 'csv',
      sourceName: 'alternate-supplier.csv',
      discoveredFields: ['parent_code', 'item_code', 'title'],
      records: [
        {
          recordIndex: 0,
          location: { kind: 'csv-row', rowNumber: 2 },
          values: {
            parent_code: 'FAMILY-10',
            item_code: 'ITEM-10-BLUE',
            title: 'Protective gear, blue',
          },
        },
      ],
    });

    expect(result.records[0]?.location).toEqual({
      kind: 'csv-row',
      rowNumber: 2,
    });
  });

  it('represents an XML element with flattened simple paths', () => {
    const result = parsedSourceDocumentSchema.parse({
      format: 'xml',
      sourceName: 'centrano-sanitized.xml',
      discoveredFields: ['group_id', 'model', 'dimensions.weight'],
      records: [
        {
          recordIndex: 0,
          location: {
            kind: 'xml-element',
            elementPath: '/data/product',
            occurrence: 1,
          },
          values: {
            group_id: '259600000',
            model: '259600120',
            'dimensions.weight': '241',
          },
        },
      ],
    });

    expect(result.records[0]?.values['dimensions.weight']).toBe('241');
  });

  it('rejects duplicate fields and a location from the wrong format', () => {
    const result = parsedSourceDocumentSchema.safeParse({
      format: 'csv',
      sourceName: 'invalid.csv',
      discoveredFields: ['sku', 'sku'],
      records: [
        {
          recordIndex: 0,
          location: {
            kind: 'xml-element',
            elementPath: '/data/product',
            occurrence: 1,
          },
          values: { sku: 'A-1' },
        },
      ],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map(({ path }) => path.join('.'))).toEqual([
        'discoveredFields',
        'records.0.location',
      ]);
    }
  });
});

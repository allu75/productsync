import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import type { SupplierMappingProfile } from '../importing/mapping-profile.js';
import { createMappingPreview } from '../importing/mapping-preview.js';
import { buildNormalizedProductCandidates } from '../importing/normalized-candidate-builder.js';
import { parseXmlSource } from '../importing/xml-parser.js';

const profile: SupplierMappingProfile = {
  profileId: 'centrano-sanitized-xml',
  name: 'Centrano sanitized XML',
  source: { format: 'xml', recordPath: 'data.product' },
  groupingSourceField: 'group_id',
  mappings: [
    {
      sourceField: 'group_id',
      target: { kind: 'field', field: 'group.externalGroupReference' },
      transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
    },
    {
      sourceField: 'model',
      target: { kind: 'field', field: 'variant.supplierSku' },
      transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
    },
    {
      sourceField: 'ean',
      target: { kind: 'field', field: 'variant.ean' },
      transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
    },
    {
      sourceField: 'in_stock',
      target: {
        kind: 'field',
        field: 'variant.supplierStock.reportedQuantity',
      },
      transformations: [{ kind: 'parse-integer' }],
    },
    {
      sourceField: 'dimensions.weight',
      target: { kind: 'field', field: 'variant.dimensions.weightGrams' },
      transformations: [{ kind: 'parse-integer' }],
    },
  ],
};

function fixture() {
  return readFileSync(
    new URL('../../../../samples/xml/centrano-sanitized.xml', import.meta.url),
    'utf8',
  );
}

describe('XML normalization integration', () => {
  it('maps repeated XML products into the shared grouped product model', () => {
    const document = parseXmlSource({
      sourceName: 'centrano-sanitized.xml',
      recordPath: 'data.product',
      content: fixture(),
    });

    expect(document.records).toHaveLength(2);
    expect(document.discoveredFields).toEqual(
      expect.arrayContaining([
        'group_id',
        'model',
        'ean',
        'in_stock',
        'dimensions.weight',
      ]),
    );

    const preview = createMappingPreview(document, profile);
    expect(preview).toMatchObject({
      success: true,
      recordCount: 2,
      fieldErrorCount: 0,
    });
    if (!preview.success) {
      throw new Error('XML-profilen skulle passe til testkataloget.');
    }

    const result = buildNormalizedProductCandidates(
      preview,
      profile,
      'xml-integration-import-1',
    );

    expect(result).toMatchObject({
      candidateCount: 1,
      issueCount: 0,
      candidates: [
        {
          candidateKey: 'group:259600000',
          requiresManualGrouping: false,
          issues: [],
          product: {
            supplierProfileId: 'centrano-sanitized-xml',
            importRunId: 'xml-integration-import-1',
            externalGroupReference: '259600000',
            variants: [
              {
                supplierSku: '259600120',
                ean: '5061106651881',
                supplierStock: { reportedQuantity: 20 },
                dimensions: { weightGrams: 241 },
              },
              {
                supplierSku: '259600121',
                ean: null,
                supplierStock: { reportedQuantity: 0 },
                dimensions: { weightGrams: 0 },
              },
            ],
          },
        },
      ],
    });
  });
});

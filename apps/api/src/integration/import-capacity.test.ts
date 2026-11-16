import { performance } from 'node:perf_hooks';

import { describe, expect, it } from 'vitest';

import { parseCsvSource } from '../importing/csv-parser.js';
import type { SupplierMappingProfile } from '../importing/mapping-profile.js';
import { createMappingPreview } from '../importing/mapping-preview.js';
import { buildNormalizedProductCandidates } from '../importing/normalized-candidate-builder.js';

const RECORD_COUNT = 7_500;
const VARIANTS_PER_GROUP = 2;

function createCapacityCsv(): string {
  const rows = [
    'group_code;sku;ean;title;colour;size;cost_dkk;stock_status;weight_grams',
  ];

  for (let recordIndex = 0; recordIndex < RECORD_COUNT; recordIndex += 1) {
    const groupNumber = Math.floor(recordIndex / VARIANTS_PER_GROUP) + 1;
    const variantNumber = (recordIndex % VARIANTS_PER_GROUP) + 1;
    const paddedRecord = (recordIndex + 1).toString().padStart(8, '0');
    rows.push(
      [
        `FAMILY-${groupNumber.toString().padStart(4, '0')}`,
        `SKU-${paddedRecord}`,
        `5701${paddedRecord}`,
        `Capacity product ${groupNumber}`,
        variantNumber === 1 ? 'Blue' : 'Red',
        variantNumber === 1 ? 'M' : 'L',
        `${100 + (recordIndex % 900)},95`,
        recordIndex % 3 === 0 ? 'limited' : 'available',
        (500 + (recordIndex % 1_500)).toString(),
      ].join(';'),
    );
  }

  return rows.join('\n');
}

function createCapacityProfile(): SupplierMappingProfile {
  return {
    profileId: 'capacity-profile',
    name: 'Deterministic capacity profile',
    source: { format: 'csv', delimiter: 'semicolon' },
    groupingSourceField: 'group_code',
    mappings: [
      {
        sourceField: 'group_code',
        target: { kind: 'field', field: 'group.externalGroupReference' },
        transformations: [],
      },
      {
        sourceField: 'title',
        target: { kind: 'field', field: 'group.name' },
        transformations: [],
      },
      {
        sourceField: 'sku',
        target: { kind: 'field', field: 'variant.supplierSku' },
        transformations: [],
      },
      {
        sourceField: 'ean',
        target: { kind: 'field', field: 'variant.ean' },
        transformations: [],
      },
      {
        sourceField: 'colour',
        target: {
          kind: 'named-value',
          field: 'variant.attribute',
          name: 'Farve',
          unit: null,
        },
        transformations: [],
      },
      {
        sourceField: 'size',
        target: {
          kind: 'named-value',
          field: 'variant.attribute',
          name: 'Størrelse',
          unit: null,
        },
        transformations: [],
      },
      {
        sourceField: 'cost_dkk',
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
        sourceField: 'weight_grams',
        target: {
          kind: 'field',
          field: 'variant.dimensions.weightGrams',
        },
        transformations: [
          { kind: 'parse-decimal', decimalSeparator: 'dot' },
          { kind: 'weight-to-grams', sourceUnit: 'gram' },
        ],
      },
    ],
  };
}

describe('import capacity', () => {
  it(
    'parses, validates and normalizes 7,500 representative records without data loss',
    { timeout: 30_000 },
    () => {
      const startedAt = performance.now();
      const profile = createCapacityProfile();
      const document = parseCsvSource({
        sourceName: 'generated-capacity.csv',
        content: createCapacityCsv(),
        delimiter: 'semicolon',
      });
      const preview = createMappingPreview(document, profile);

      expect(document.records).toHaveLength(RECORD_COUNT);
      expect(preview.success).toBe(true);
      if (!preview.success) {
        throw new Error('Kapacitetsprofilen skulle være gyldig.');
      }

      const result = buildNormalizedProductCandidates(
        preview,
        profile,
        'capacity-import-run',
      );
      const variants = result.candidates.flatMap(
        (candidate) => candidate.product.variants,
      );
      const durationMilliseconds = performance.now() - startedAt;
      const maximumResidentSetMegabytes =
        process.resourceUsage().maxRSS / 1_024;

      expect(preview.recordCount).toBe(RECORD_COUNT);
      expect(preview.fieldErrorCount).toBe(0);
      expect(result.candidateCount).toBe(RECORD_COUNT / VARIANTS_PER_GROUP);
      expect(result.issueCount).toBe(0);
      expect(variants).toHaveLength(RECORD_COUNT);
      expect(variants[0]).toMatchObject({
        supplierSku: 'SKU-00000001',
        ean: '570100000001',
        name: null,
        attributes: [
          { name: 'Farve', value: 'Blue', unit: null },
          { name: 'Størrelse', value: 'M', unit: null },
        ],
        dimensions: { weightGrams: 500 },
        purchasePrice: { decimalAmount: '100.95', currency: 'DKK' },
        supplierStock: { status: 'limited' },
      });
      expect(variants.at(-1)).toMatchObject({
        supplierSku: 'SKU-00007500',
        ean: '570100007500',
        attributes: [
          { name: 'Farve', value: 'Red', unit: null },
          { name: 'Størrelse', value: 'L', unit: null },
        ],
        dimensions: { weightGrams: 1_999 },
        purchasePrice: { decimalAmount: '399.95', currency: 'DKK' },
        supplierStock: { status: 'available' },
      });
      expect(durationMilliseconds).toBeGreaterThan(0);

      console.info(
        `Kapacitetsmåling: ${RECORD_COUNT} poster blev behandlet på ${Math.round(durationMilliseconds)} ms; maksimal RSS for testprocessen var ${maximumResidentSetMegabytes.toFixed(1)} MiB.`,
      );
    },
  );
});

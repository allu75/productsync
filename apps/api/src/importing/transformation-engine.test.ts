import { describe, expect, it } from 'vitest';

import { applyTransformations } from './transformation-engine.js';

describe('applyTransformations', () => {
  it('trims text, converts empty text to null and records every step', () => {
    const result = applyTransformations({
      rawValue: '   ',
      sourceRecordIndex: 2,
      sourceField: 'ean',
      transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
    });

    expect(result).toEqual({
      success: true,
      value: null,
      trace: [
        {
          transformationIndex: 0,
          kind: 'trim',
          input: '   ',
          output: '',
        },
        {
          transformationIndex: 1,
          kind: 'empty-to-null',
          input: '',
          output: null,
        },
      ],
    });
  });

  it.each([
    { rawValue: '249,95', separator: 'comma' as const, expected: '249.95' },
    { rawValue: '249.95', separator: 'dot' as const, expected: '249.95' },
    { rawValue: '0', separator: 'comma' as const, expected: '0' },
  ])(
    'normalizes $rawValue as decimal text',
    ({ rawValue, separator, expected }) => {
      const result = applyTransformations({
        rawValue,
        sourceRecordIndex: 0,
        sourceField: 'price',
        transformations: [
          { kind: 'parse-decimal', decimalSeparator: separator },
        ],
      });

      expect(result).toMatchObject({ success: true, value: expected });
    },
  );

  it('converts centimeters to millimeters and kilograms to grams', () => {
    const length = applyTransformations({
      rawValue: '11,5',
      sourceRecordIndex: 0,
      sourceField: 'width',
      transformations: [
        { kind: 'parse-decimal', decimalSeparator: 'comma' },
        { kind: 'length-to-millimeters', sourceUnit: 'centimeter' },
      ],
    });
    const weight = applyTransformations({
      rawValue: '0.78',
      sourceRecordIndex: 0,
      sourceField: 'weight',
      transformations: [
        { kind: 'parse-decimal', decimalSeparator: 'dot' },
        { kind: 'weight-to-grams', sourceUnit: 'kilogram' },
      ],
    });

    expect(length).toMatchObject({ success: true, value: 115 });
    expect(weight).toMatchObject({ success: true, value: 780 });
  });

  it('parses reported stock as a safe integer', () => {
    expect(
      applyTransformations({
        rawValue: '20',
        sourceRecordIndex: 0,
        sourceField: 'stock',
        transformations: [{ kind: 'parse-integer' }],
      }),
    ).toMatchObject({ success: true, value: 20 });

    expect(
      applyTransformations({
        rawValue: '20.5',
        sourceRecordIndex: 0,
        sourceField: 'stock',
        transformations: [{ kind: 'parse-integer' }],
      }),
    ).toMatchObject({ success: false, error: { code: 'INTEGER_INVALID' } });
  });

  it('maps configured stock text without changing the source profile implicitly', () => {
    const result = applyTransformations({
      rawValue: 'AVAILABLE',
      sourceRecordIndex: 1,
      sourceField: 'stock_status',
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
    });

    expect(result).toMatchObject({ success: true, value: 'available' });
  });

  it('returns a located error for invalid decimal text', () => {
    const result = applyTransformations({
      rawValue: '249,95 kr',
      sourceRecordIndex: 4,
      sourceField: 'price',
      transformations: [
        { kind: 'trim' },
        { kind: 'parse-decimal', decimalSeparator: 'comma' },
      ],
    });

    expect(result).toEqual({
      success: false,
      error: expect.objectContaining({
        code: 'DECIMAL_INVALID',
        sourceRecordIndex: 4,
        sourceField: 'price',
        rawValue: '249,95 kr',
        transformationIndex: 1,
        transformationKind: 'parse-decimal',
      }),
      trace: [
        {
          transformationIndex: 0,
          kind: 'trim',
          input: '249,95 kr',
          output: '249,95 kr',
        },
      ],
    });
  });

  it('returns a located error for an unmapped stock value', () => {
    const result = applyTransformations({
      rawValue: 'backorder',
      sourceRecordIndex: 7,
      sourceField: 'stock',
      transformations: [
        {
          kind: 'map-stock-status',
          caseSensitive: false,
          values: [{ sourceValue: 'available', targetStatus: 'available' }],
        },
      ],
    });

    expect(result).toMatchObject({
      success: false,
      error: {
        code: 'STOCK_VALUE_UNMAPPED',
        sourceRecordIndex: 7,
        sourceField: 'stock',
      },
    });
  });

  it('rejects transformations in an incompatible order', () => {
    const result = applyTransformations({
      rawValue: '11,5',
      sourceRecordIndex: 0,
      sourceField: 'width',
      transformations: [
        { kind: 'length-to-millimeters', sourceUnit: 'centimeter' },
      ],
    });

    expect(result).toMatchObject({
      success: false,
      error: { code: 'MEASUREMENT_INVALID', transformationIndex: 0 },
    });
  });
});

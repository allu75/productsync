import { describe, expect, it } from 'vitest';
import { compareField, compareFields } from './field-comparison.js';

describe('compareField', () => {
  it('keeps equal values and missing supplier values unchanged', () => {
    expect(
      compareField({
        field: 'weightGrams',
        existingValue: 250,
        supplierValue: 250,
        matchAssurance: 'safe',
      }),
    ).toMatchObject({ outcome: 'unchanged', reason: 'VALUES_EQUAL' });
    expect(
      compareField({
        field: 'description',
        existingValue: 'Lokal tekst',
        supplierValue: null,
        matchAssurance: 'safe',
      }),
    ).toMatchObject({
      outcome: 'unchanged',
      reason: 'SUPPLIER_VALUE_MISSING',
    });
  });

  it('blocks differences while the match is unresolved', () => {
    expect(
      compareField({
        field: 'weightGrams',
        existingValue: 200,
        supplierValue: 250,
        matchAssurance: 'unresolved',
      }),
    ).toMatchObject({
      outcome: 'blocked',
      reason: 'MATCH_UNRESOLVED',
      allowedActions: ['keep-existing'],
    });
  });

  it.each(['salePrice', 'categories'] as const)(
    'always protects %s from supplier changes',
    (field) => {
      expect(
        compareField({
          field,
          existingValue: field === 'categories' ? ['2'] : '199.00',
          supplierValue: field === 'categories' ? ['7'] : '99.00',
          matchAssurance: 'safe',
        }),
      ).toMatchObject({
        outcome: 'protected',
        reason: 'FIELD_PROTECTED',
        allowedActions: ['keep-existing'],
      });
    },
  );

  it.each(['ean', 'images'] as const)(
    'protects an existing %s value',
    (field) => {
      expect(
        compareField({
          field,
          existingValue: field === 'images' ? ['local.jpg'] : '5701234567899',
          supplierValue:
            field === 'images' ? ['supplier.jpg'] : '5012345678900',
          matchAssurance: 'safe',
        }).outcome,
      ).toBe('protected');
    },
  );

  it.each([
    ['ean', null, '5701234567899', 'missing-ean'],
    ['images', [], ['supplier.jpg'], 'missing-images'],
  ] as const)(
    'allows explicit approval when %s is missing locally',
    (field, existingValue, supplierValue, approvalGroup) => {
      expect(
        compareField({
          field,
          existingValue,
          supplierValue,
          matchAssurance: 'manual-confirmed',
        }),
      ).toMatchObject({
        outcome: 'explicit-approval',
        approvalGroup,
        defaultAction: 'keep-existing',
        allowedActions: ['keep-existing', 'use-supplier'],
      });
    },
  );

  it.each([
    ['description', 'description'],
    ['purchasePrice', 'purchase-price'],
  ] as const)('puts %s in its own approval group', (field, approvalGroup) => {
    expect(
      compareField({
        field,
        existingValue: 'old',
        supplierValue: 'new',
        matchAssurance: 'safe',
      }),
    ).toMatchObject({ outcome: 'explicit-approval', approvalGroup });
  });

  it('groups specifications, dimensions and weight as technical data', () => {
    const comparisons = compareFields(
      (
        [
          'specification',
          'depthMillimeters',
          'widthMillimeters',
          'heightMillimeters',
          'weightGrams',
        ] as const
      ).map((field) => ({
        field,
        existingValue: 1,
        supplierValue: 2,
        matchAssurance: 'safe' as const,
      })),
    );
    expect(
      comparisons.every(
        (comparison) =>
          comparison.outcome === 'review' &&
          comparison.approvalGroup === 'technical-data',
      ),
    ).toBe(true);
  });

  it('keeps supplier stock informational and out of allowed changes', () => {
    expect(
      compareField({
        field: 'supplierStock',
        existingValue: null,
        supplierValue: { status: 'available', quantity: 20 },
        matchAssurance: 'safe',
      }),
    ).toMatchObject({
      outcome: 'informational',
      reason: 'SUPPLIER_STOCK_INFORMATION_ONLY',
      allowedActions: ['keep-existing'],
    });
  });
});

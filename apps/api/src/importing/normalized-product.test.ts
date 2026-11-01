import { describe, expect, it } from 'vitest';

import {
  normalizedMoneySchema,
  normalizedProductGroupSchema,
  validateNormalizedProductForPurpose,
  type NormalizedProductGroup,
  type NormalizedVariant,
} from './normalized-product.js';

function createVariant(
  overrides: Partial<NormalizedVariant> = {},
): NormalizedVariant {
  return {
    sourceRecordIndex: 0,
    supplierSku: 'ITEM-1',
    ean: '05701234567898',
    name: null,
    attributes: [],
    description: null,
    dimensions: {
      depthMillimeters: 0,
      widthMillimeters: null,
      heightMillimeters: null,
      weightGrams: 780,
      volumeCubicCentimeters: null,
    },
    purchasePrice: {
      decimalAmount: '249.95',
      currency: 'DKK',
      taxBasis: 'exclusive',
    },
    suggestedRetailPrice: null,
    suggestedOfferPrice: null,
    supplierStock: {
      status: 'available',
      reportedQuantity: 20,
      isMinimumQuantity: true,
      observedAt: null,
    },
    images: [],
    ...overrides,
  };
}

function createGroup(
  overrides: Partial<NormalizedProductGroup> = {},
): NormalizedProductGroup {
  return {
    supplierProfileId: 'supplier-1',
    importRunId: 'import-1',
    externalGroupReference: 'FAMILY-10',
    mainReference: null,
    name: null,
    brand: null,
    description: null,
    specifications: [],
    images: [],
    variants: [createVariant()],
    provenance: [
      {
        fieldPath: 'variants.0.supplierSku',
        sourceRecordIndex: 0,
        sourceField: 'item_code',
        rawValue: 'ITEM-1',
        transformation: 'trim',
      },
    ],
    ...overrides,
  };
}

describe('normalizedProductGroupSchema', () => {
  it('accepts incomplete supplier data while preserving zero, null and provenance', () => {
    const result = normalizedProductGroupSchema.parse(createGroup());

    expect(result.name).toBeNull();
    expect(result.variants[0]?.dimensions.depthMillimeters).toBe(0);
    expect(result.variants[0]?.dimensions.widthMillimeters).toBeNull();
    expect(result.variants[0]?.ean).toBe('05701234567898');
    expect(result.provenance[0]).toMatchObject({
      fieldPath: 'variants.0.supplierSku',
      rawValue: 'ITEM-1',
    });
  });

  it('requires money to use decimal text, ISO currency and an explicit tax basis', () => {
    expect(
      normalizedMoneySchema.safeParse({
        decimalAmount: '249.95',
        currency: 'DKK',
        taxBasis: 'unknown',
      }).success,
    ).toBe(true);

    expect(
      normalizedMoneySchema.safeParse({
        decimalAmount: 249.95,
        currency: 'kr',
        taxBasis: null,
      }).success,
    ).toBe(false);
  });
});

describe('validateNormalizedProductForPurpose', () => {
  it.each(['matching', 'update'] as const)(
    'allows incomplete values for %s',
    (purpose) => {
      expect(
        validateNormalizedProductForPurpose(createGroup(), purpose),
      ).toEqual({
        valid: true,
        issues: [],
      });
    },
  );

  it('requires name, main reference and variant SKU for creation', () => {
    const group = createGroup({
      variants: [createVariant({ supplierSku: null })],
    });

    expect(validateNormalizedProductForPurpose(group, 'creation')).toEqual({
      valid: false,
      issues: [
        expect.objectContaining({ code: 'GROUP_NAME_REQUIRED' }),
        expect.objectContaining({ code: 'MAIN_REFERENCE_REQUIRED' }),
        expect.objectContaining({ code: 'VARIANT_SKU_REQUIRED' }),
      ],
    });
  });

  it('accepts a complete creation candidate', () => {
    const group = createGroup({
      name: 'Protective gear',
      mainReference: 'FAMILY-10',
    });

    expect(validateNormalizedProductForPurpose(group, 'creation')).toEqual({
      valid: true,
      issues: [],
    });
  });

  it('rejects duplicate variant SKUs during creation', () => {
    const group = createGroup({
      name: 'Protective gear',
      mainReference: 'FAMILY-10',
      variants: [
        createVariant({ sourceRecordIndex: 0 }),
        createVariant({ sourceRecordIndex: 1 }),
      ],
    });

    expect(validateNormalizedProductForPurpose(group, 'creation')).toEqual({
      valid: false,
      issues: [
        expect.objectContaining({
          code: 'VARIANT_SKU_DUPLICATE',
          fieldPath: 'variants.1.supplierSku',
        }),
      ],
    });
  });
});

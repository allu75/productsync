import { describe, expect, it, vi } from 'vitest';
import { approveChangePlan } from '../../planning/change-plan-approval.js';
import {
  buildChangePlan,
  type ProductCreationVariant,
} from '../../planning/change-plan.js';
import {
  buildCombinationCreationXml,
  executeApprovedProductCreation,
  resolveCreationVariantsFromOptions,
  type ProductCreateOperations,
} from './product-create-executor.js';

function approvedCreationPlan() {
  const plan = buildChangePlan({
    planId: 'plan-create-1',
    importRunId: 'import-1',
    createdAt: '2026-11-12T20:00:00+01:00',
    comparisons: [],
    decisions: [],
    creations: [
      {
        candidateKey: 'group:FAMILY-10',
        sourceVariantIndexes: [0, 1],
        variants: [
          {
            sourceVariantIndex: 0,
            supplierSku: 'ITEM-10-BLUE',
            ean: '5701234567898',
            name: 'Protective gear, blue',
            attributes: [
              { name: 'Color', value: 'Blue' },
              { name: 'Size', value: 'M' },
            ],
            weightGrams: 780,
          },
          {
            sourceVariantIndex: 1,
            supplierSku: 'ITEM-10-RED',
            ean: null,
            name: 'Protective gear, red',
            attributes: [
              { name: 'Color', value: 'Red' },
              { name: 'Size', value: 'L' },
            ],
            weightGrams: 0,
          },
        ],
        plan: {
          languageId: 1,
          shopId: 1,
          categoryId: 2,
          taxRulesGroupId: 0,
          productType: 'combinations',
          reference: 'FAMILY-10',
          name: 'Protective gear, blue',
          linkRewrite: 'protective-gear-blue',
        },
      },
    ],
  });
  const approval = approveChangePlan(
    plan,
    { confirmed: true, note: null },
    {
      approvalId: 'approval-1',
      actorUserId: 'operator-1',
      approvedAt: '2026-11-12T20:01:00+01:00',
    },
  );
  return { plan, approval };
}

function product() {
  return {
    id: 25,
    reference: 'FAMILY-10',
    active: false,
    price: '0.000000',
    defaultCategoryId: 2,
    defaultShopId: 1,
    taxRulesGroupId: 0,
    state: true,
    productType: 'combinations',
    visibility: 'none',
    availableForOrder: false,
    showPrice: false,
    name: 'Protective gear, blue',
    linkRewrite: 'protective-gear-blue',
  };
}

describe('safe product creation executor', () => {
  it('resolves every approved attribute before any product write', () => {
    const { plan } = approvedCreationPlan();
    const resolved = resolveCreationVariantsFromOptions(
      plan.creations[0]!.variants,
      [
        { groupId: 1, groupName: 'Color', valueId: 10, valueName: 'Blue' },
        { groupId: 1, groupName: 'Color', valueId: 11, valueName: 'Red' },
        { groupId: 2, groupName: 'Size', valueId: 20, valueName: 'M' },
        { groupId: 2, groupName: 'Size', valueId: 21, valueName: 'L' },
      ],
    );
    expect(resolved.map(({ optionValueIds }) => optionValueIds)).toEqual([
      [10, 20],
      [11, 21],
    ]);
  });

  it('builds a zero-price combination with converted weight', () => {
    const { plan } = approvedCreationPlan();
    const xml = buildCombinationCreationXml({
      productId: 25,
      variant: {
        ...plan.creations[0]!.variants[0]!,
        optionValueIds: [10, 20],
      },
      defaultOn: true,
      weightUnit: 'kg',
    });
    expect(xml).toContain('<reference><![CDATA[ITEM-10-BLUE]]></reference>');
    expect(xml).toContain('<price><![CDATA[0]]></price>');
    expect(xml).toContain('<weight><![CDATA[0.78]]></weight>');
    expect(xml).toContain('<default_on><![CDATA[1]]></default_on>');
  });

  it('creates and verifies the restrictive product and both combinations', async () => {
    const { plan, approval } = approvedCreationPlan();
    let storedProduct: ReturnType<typeof product> | null = null;
    const storedVariants: Array<{
      id: number;
      productId: number;
      reference: string;
      ean13: string | null;
      priceImpact: string;
      weightImpact: string;
      quantity: null;
      imageIds: never[];
      options: Array<{
        groupId: number;
        groupName: string;
        valueId: number;
        valueName: string;
      }>;
    }> = [];
    const operations: ProductCreateOperations = {
      requireWriteVersion: vi.fn().mockResolvedValue(undefined),
      findProduct: vi.fn(async () => storedProduct),
      resolveVariants: vi.fn(async (variants: ProductCreationVariant[]) =>
        variants.map((variant: ProductCreationVariant, index: number) => ({
          ...variant,
          optionValueIds: index === 0 ? [10, 20] : [11, 21],
        })),
      ),
      createProduct: vi.fn(async () => {
        storedProduct = product();
      }),
      createCombination: vi.fn(async ({ productId, variant }) => {
        storedVariants.push({
          id: storedVariants.length + 1,
          productId,
          reference: variant.supplierSku,
          ean13: variant.ean,
          priceImpact: '0.000000',
          weightImpact: '0.000000',
          quantity: null,
          imageIds: [],
          options: variant.optionValueIds.map((valueId: number) => ({
            groupId: valueId < 20 ? 1 : 2,
            groupName: valueId < 20 ? 'Color' : 'Size',
            valueId,
            valueName: String(valueId),
          })),
        });
      }),
      listVariants: vi.fn(async () => storedVariants),
    };

    await expect(
      executeApprovedProductCreation({ plan, approval, operations }),
    ).resolves.toEqual({
      status: 'succeeded',
      productId: 25,
      reference: 'FAMILY-10',
      createdProduct: true,
      createdCombinations: 2,
    });
    expect(operations.createProduct).toHaveBeenCalledOnce();
    expect(operations.createCombination).toHaveBeenCalledTimes(2);
  });

  it('stops before product creation when an attribute cannot be resolved', async () => {
    const { plan, approval } = approvedCreationPlan();
    const operations: ProductCreateOperations = {
      requireWriteVersion: vi.fn().mockResolvedValue(undefined),
      findProduct: vi.fn(),
      resolveVariants: vi
        .fn()
        .mockRejectedValue(new Error('missing option value')),
      createProduct: vi.fn(),
      createCombination: vi.fn(),
      listVariants: vi.fn(),
    };
    await expect(
      executeApprovedProductCreation({ plan, approval, operations }),
    ).rejects.toThrow('missing option value');
    expect(operations.findProduct).not.toHaveBeenCalled();
    expect(operations.createProduct).not.toHaveBeenCalled();
  });
});

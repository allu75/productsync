import {
  approvalMatchesPlan,
  type ChangePlanApproval,
} from '../../planning/change-plan-approval.js';
import type {
  ChangePlan,
  ProductCreationVariant,
} from '../../planning/change-plan.js';
import type { PrestaShopConnection } from './client.js';
import { listProductsPage } from './client.js';
import { buildDraftProductCreationXml } from './product-creation-plan.js';
import {
  readProductDefaultsByReference,
  type PrestaShopProductDefaults,
} from './product-defaults.js';
import { requestPrestaShop } from './request.js';
import {
  listProductVariants,
  type PrestaShopVariantSummary,
} from './variants.js';
import { requireVerifiedPrestaShopWriteVersion } from './version.js';

type Creation = ChangePlan['creations'][number];

export type ResolvedCreationVariant = ProductCreationVariant & {
  optionValueIds: number[];
};

export type ProductCreateOperations = {
  requireWriteVersion: () => Promise<void>;
  findProduct: (reference: string) => Promise<PrestaShopProductDefaults | null>;
  resolveVariants: (
    variants: ProductCreationVariant[],
  ) => Promise<ResolvedCreationVariant[]>;
  createProduct: (creation: Creation) => Promise<void>;
  createCombination: (input: {
    productId: number;
    variant: ResolvedCreationVariant;
    defaultOn: boolean;
  }) => Promise<void>;
  listVariants: (productId: number) => Promise<PrestaShopVariantSummary[]>;
};

export type ProductCreateExecutionResult = {
  status: 'succeeded';
  productId: number;
  reference: string;
  createdProduct: boolean;
  createdCombinations: number;
};

export class ProductCreateExecutionError extends Error {
  readonly code:
    | 'UNSUPPORTED_EXECUTION_PLAN'
    | 'APPROVAL_MISMATCH'
    | 'DUPLICATE_PRODUCT_REFERENCE'
    | 'OPTION_VALUE_NOT_FOUND'
    | 'WRITE_VERIFICATION_FAILED';

  constructor(code: ProductCreateExecutionError['code'], message: string) {
    super(message);
    this.name = 'ProductCreateExecutionError';
    this.code = code;
  }
}

function escapeCdata(value: string): string {
  return value.replaceAll(']]>', ']]]]><![CDATA[>');
}

export function buildCombinationCreationXml(input: {
  productId: number;
  variant: ResolvedCreationVariant;
  defaultOn: boolean;
  weightUnit: 'kg' | 'g';
}): string {
  const { productId, variant, defaultOn } = input;
  const weight =
    variant.weightGrams === null
      ? 0
      : input.weightUnit === 'kg'
        ? variant.weightGrams / 1000
        : variant.weightGrams;
  const optionValues = variant.optionValueIds
    .map(
      (id) =>
        `<product_option_value><id><![CDATA[${id}]]></id></product_option_value>`,
    )
    .join('');
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">',
    '<combination>',
    `<id_product><![CDATA[${productId}]]></id_product>`,
    `<reference><![CDATA[${escapeCdata(variant.supplierSku)}]]></reference>`,
    `<ean13><![CDATA[${escapeCdata(variant.ean ?? '')}]]></ean13>`,
    '<price><![CDATA[0]]></price>',
    `<weight><![CDATA[${weight}]]></weight>`,
    `<default_on><![CDATA[${defaultOn ? 1 : 0}]]></default_on>`,
    '<minimal_quantity><![CDATA[1]]></minimal_quantity>',
    '<associations><product_option_values>',
    optionValues,
    '</product_option_values></associations>',
    '</combination>',
    '</prestashop>',
  ].join('');
}

function supportedCreation(plan: ChangePlan): Creation {
  const creation = plan.creations[0];
  if (
    plan.updates.length !== 0 ||
    plan.creations.length !== 1 ||
    !creation ||
    creation.variants.length !== creation.sourceVariantIndexes.length ||
    creation.variants.some(
      (variant, index) =>
        variant.sourceVariantIndex !== creation.sourceVariantIndexes[index],
    ) ||
    (creation.plan.productType === 'standard' &&
      creation.variants.length !== 1) ||
    (creation.plan.productType === 'combinations' &&
      creation.variants.length < 2)
  ) {
    throw new ProductCreateExecutionError(
      'UNSUPPORTED_EXECUTION_PLAN',
      'Produktoprettelsen kræver præcis ét komplet, godkendt produkt med de tilhørende varianter.',
    );
  }
  return creation;
}

function productMatchesCreation(
  product: PrestaShopProductDefaults,
  creation: Creation,
): boolean {
  return (
    product.reference === creation.plan.reference &&
    product.name === creation.plan.name &&
    product.linkRewrite === creation.plan.linkRewrite &&
    product.defaultCategoryId === creation.plan.categoryId &&
    product.defaultShopId === creation.plan.shopId &&
    product.taxRulesGroupId === creation.plan.taxRulesGroupId &&
    product.productType === creation.plan.productType &&
    !product.active &&
    product.visibility === 'none' &&
    !product.availableForOrder &&
    !product.showPrice &&
    Number(product.price) === 0
  );
}

function normalized(value: string | null): string {
  return (value ?? '').trim().toLocaleLowerCase('en-US');
}

function existingCombination(
  existing: PrestaShopVariantSummary[],
  variant: ResolvedCreationVariant,
): PrestaShopVariantSummary | undefined {
  return existing.find(
    (item) => normalized(item.reference) === normalized(variant.supplierSku),
  );
}

function combinationMatches(
  existing: PrestaShopVariantSummary,
  expected: ResolvedCreationVariant,
): boolean {
  const existingIds = existing.options.map(({ valueId }) => valueId).sort();
  const expectedIds = [...expected.optionValueIds].sort();
  return (
    normalized(existing.ean13) === normalized(expected.ean) &&
    JSON.stringify(existingIds) === JSON.stringify(expectedIds)
  );
}

export async function executeApprovedProductCreation(input: {
  plan: ChangePlan;
  approval: ChangePlanApproval;
  operations: ProductCreateOperations;
}): Promise<ProductCreateExecutionResult> {
  const creation = supportedCreation(input.plan);
  if (!approvalMatchesPlan(input.approval, input.plan)) {
    throw new ProductCreateExecutionError(
      'APPROVAL_MISMATCH',
      'Godkendelsen matcher ikke den produktoprettelse, der forsøges udført.',
    );
  }

  await input.operations.requireWriteVersion();
  const resolved =
    creation.plan.productType === 'combinations'
      ? await input.operations.resolveVariants(creation.variants)
      : creation.variants.map((variant) => ({
          ...variant,
          optionValueIds: [],
        }));
  if (
    creation.plan.productType === 'combinations' &&
    resolved.some((variant) => variant.optionValueIds.length === 0)
  ) {
    throw new ProductCreateExecutionError(
      'OPTION_VALUE_NOT_FOUND',
      'Alle kombinationer skal have mindst én entydig egenskab i PrestaShop.',
    );
  }

  let product = await input.operations.findProduct(creation.plan.reference);
  let createdProduct = false;
  if (product && !productMatchesCreation(product, creation)) {
    throw new ProductCreateExecutionError(
      'DUPLICATE_PRODUCT_REFERENCE',
      'Produktreferencen findes allerede, men produktet svarer ikke til den godkendte restriktive kladde.',
    );
  }
  if (!product) {
    await input.operations.createProduct(creation);
    product = await input.operations.findProduct(creation.plan.reference);
    createdProduct = true;
  }
  if (!product || !productMatchesCreation(product, creation)) {
    throw new ProductCreateExecutionError(
      'WRITE_VERIFICATION_FAILED',
      'PrestaShop bekræftede ikke den restriktive produktkladde.',
    );
  }

  let createdCombinations = 0;
  if (creation.plan.productType === 'combinations') {
    let existing = await input.operations.listVariants(product.id);
    for (const [index, variant] of resolved.entries()) {
      const found = existingCombination(existing, variant);
      if (found) {
        if (!combinationMatches(found, variant)) {
          throw new ProductCreateExecutionError(
            'DUPLICATE_PRODUCT_REFERENCE',
            `Variantreferencen "${variant.supplierSku}" findes med andre egenskaber.`,
          );
        }
        continue;
      }
      await input.operations.createCombination({
        productId: product.id,
        variant,
        defaultOn: index === 0,
      });
      createdCombinations += 1;
      existing = await input.operations.listVariants(product.id);
      const verified = existingCombination(existing, variant);
      if (!verified || !combinationMatches(verified, variant)) {
        throw new ProductCreateExecutionError(
          'WRITE_VERIFICATION_FAILED',
          `PrestaShop bekræftede ikke varianten "${variant.supplierSku}".`,
        );
      }
    }
    if (existing.length !== resolved.length) {
      throw new ProductCreateExecutionError(
        'WRITE_VERIFICATION_FAILED',
        'Produktkladden indeholder et andet antal kombinationer end den godkendte plan.',
      );
    }
  }

  return {
    status: 'succeeded',
    productId: product.id,
    reference: product.reference,
    createdProduct,
    createdCombinations,
  };
}

type OptionLookup = Array<{
  groupId: number;
  groupName: string;
  valueId: number;
  valueName: string;
}>;

export function resolveCreationVariantsFromOptions(
  variants: ProductCreationVariant[],
  options: OptionLookup,
): ResolvedCreationVariant[] {
  return variants.map((variant) => ({
    ...structuredClone(variant),
    optionValueIds: variant.attributes.map((attribute) => {
      const matches = options.filter(
        (option) =>
          normalized(option.groupName) === normalized(attribute.name) &&
          normalized(option.valueName) === normalized(attribute.value),
      );
      if (matches.length !== 1) {
        throw new ProductCreateExecutionError(
          'OPTION_VALUE_NOT_FOUND',
          `Egenskaben "${attribute.name}: ${attribute.value}" findes ikke entydigt i PrestaShop.`,
        );
      }
      return matches[0]!.valueId;
    }),
  }));
}

export function createProductCreateOperations(input: {
  connection: PrestaShopConnection;
  weightUnit: 'kg' | 'g';
  optionLookup: () => Promise<OptionLookup>;
  fetchImplementation?: typeof fetch;
}): ProductCreateOperations {
  const fetchImplementation = input.fetchImplementation ?? fetch;
  return {
    requireWriteVersion: async () => {
      await requireVerifiedPrestaShopWriteVersion(
        input.connection,
        fetchImplementation,
      );
    },
    findProduct: async (reference) => {
      const page = await listProductsPage(
        input.connection,
        { reference, limit: 2 },
        fetchImplementation,
      );
      if (page.items.length === 0) return null;
      if (page.items.length !== 1) {
        throw new ProductCreateExecutionError(
          'DUPLICATE_PRODUCT_REFERENCE',
          'Produktreferencen findes mere end én gang i PrestaShop.',
        );
      }
      return readProductDefaultsByReference(
        input.connection,
        reference,
        fetchImplementation,
      );
    },
    resolveVariants: async (variants) =>
      resolveCreationVariantsFromOptions(variants, await input.optionLookup()),
    createProduct: async (creation) => {
      await requestPrestaShop(
        input.connection,
        new URL('/api/products', input.connection.baseUrl),
        {
          method: 'POST',
          headers: {
            Accept: 'application/xml',
            'Content-Type': 'application/xml',
          },
          body: buildDraftProductCreationXml(creation.plan),
        },
        fetchImplementation,
      );
    },
    createCombination: async ({ productId, variant, defaultOn }) => {
      await requestPrestaShop(
        input.connection,
        new URL('/api/combinations', input.connection.baseUrl),
        {
          method: 'POST',
          headers: {
            Accept: 'application/xml',
            'Content-Type': 'application/xml',
          },
          body: buildCombinationCreationXml({
            productId,
            variant,
            defaultOn,
            weightUnit: input.weightUnit,
          }),
        },
        fetchImplementation,
      );
    },
    listVariants: (productId) =>
      listProductVariants(input.connection, productId, fetchImplementation),
  };
}

import {
  listProductsPage,
  type PrestaShopConnection,
  type PrestaShopProductPage,
} from './client.js';
import {
  listProductVariants,
  type PrestaShopVariantSummary,
} from './variants.js';
import type { MatchTargetVariant } from '../../matching/variant-matcher.js';

export type PrestaShopMatchTarget = MatchTargetVariant & {
  productName: string;
  variantLabel: string | null;
  active: boolean;
};

export type PrestaShopMatchTargetIndex = {
  productsScanned: number;
  destinations: PrestaShopMatchTarget[];
};

type MatchTargetIndexDependencies = {
  listProductsPage: (
    connection: PrestaShopConnection,
    query: { offset: number; limit: number },
    fetchImplementation: typeof fetch,
  ) => Promise<PrestaShopProductPage>;
  listProductVariants: (
    connection: PrestaShopConnection,
    productId: number,
    fetchImplementation: typeof fetch,
  ) => Promise<PrestaShopVariantSummary[]>;
};

export type BuildPrestaShopMatchTargetIndexOptions = {
  pageSize?: number;
  maxProducts?: number;
};

function variantLabel(variant: PrestaShopVariantSummary): string | null {
  if (variant.options.length === 0) return null;
  return variant.options
    .map((option) => `${option.groupName}: ${option.valueName}`)
    .join(', ');
}

export async function buildPrestaShopMatchTargetIndex(
  connection: PrestaShopConnection,
  options: BuildPrestaShopMatchTargetIndexOptions = {},
  fetchImplementation: typeof fetch = fetch,
  dependencies: MatchTargetIndexDependencies = {
    listProductsPage,
    listProductVariants,
  },
): Promise<PrestaShopMatchTargetIndex> {
  const pageSize = options.pageSize ?? 100;
  const maxProducts = options.maxProducts ?? 10_000;

  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    throw new Error('Sideantal skal være et heltal mellem 1 og 100.');
  }
  if (!Number.isInteger(maxProducts) || maxProducts < 1) {
    throw new Error('Maksimalt produktantal skal være et positivt heltal.');
  }

  const destinations: PrestaShopMatchTarget[] = [];
  let offset = 0;
  let productsScanned = 0;
  let hasMore = true;

  while (hasMore) {
    const page = await dependencies.listProductsPage(
      connection,
      { offset, limit: pageSize },
      fetchImplementation,
    );
    if (productsScanned + page.items.length > maxProducts) {
      throw new Error(
        `PrestaShop-kataloget overskred sikkerhedsgrænsen på ${maxProducts} produkter.`,
      );
    }

    for (const product of page.items) {
      const variants = await dependencies.listProductVariants(
        connection,
        product.id,
        fetchImplementation,
      );

      if (variants.length === 0) {
        destinations.push({
          productId: product.id,
          variantId: null,
          ean: product.ean13,
          sku: product.reference,
          productName: product.name,
          variantLabel: null,
          active: product.active,
        });
        continue;
      }

      destinations.push(
        ...variants.map((variant) => ({
          productId: product.id,
          variantId: variant.id,
          ean: variant.ean13,
          sku: variant.reference,
          productName: product.name,
          variantLabel: variantLabel(variant),
          active: product.active,
        })),
      );
    }

    productsScanned += page.items.length;
    offset += page.items.length;
    hasMore = page.hasMore;

    if (page.hasMore && page.items.length === 0) {
      throw new Error('PrestaShop-paginationen fortsatte uden produkter.');
    }
  }

  return { productsScanned, destinations };
}

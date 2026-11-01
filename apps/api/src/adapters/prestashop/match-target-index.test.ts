import { describe, expect, it, vi } from 'vitest';
import type { PrestaShopProductPage } from './client.js';
import type { PrestaShopVariantSummary } from './variants.js';
import { buildPrestaShopMatchTargetIndex } from './match-target-index.js';

const connection = {
  baseUrl: 'http://localhost:8080',
  apiKey: 'A'.repeat(32),
  languageId: 1,
};

const pages: PrestaShopProductPage[] = [
  {
    items: [
      {
        id: 1,
        reference: 'SIMPLE-1',
        ean13: '5701234567899',
        price: '10.000000',
        active: true,
        name: 'Standardprodukt',
      },
      {
        id: 2,
        reference: 'PARENT-2',
        ean13: '4006381333931',
        price: '20.000000',
        active: false,
        name: 'Produkt med varianter',
      },
    ],
    offset: 0,
    limit: 2,
    hasMore: true,
  },
  { items: [], offset: 2, limit: 2, hasMore: false },
];

const combination: PrestaShopVariantSummary = {
  id: 21,
  productId: 2,
  reference: 'VARIANT-BLUE',
  ean13: '5012345678900',
  priceImpact: '0.000000',
  weightImpact: '0.000000',
  quantity: 3,
  imageIds: [],
  options: [
    {
      groupId: 1,
      groupName: 'Farve',
      valueId: 7,
      valueName: 'Blå',
    },
  ],
};

describe('buildPrestaShopMatchTargetIndex', () => {
  it('paginates products and maps simple products and combinations', async () => {
    const listProductsPage = vi.fn(async (_connection, query) => {
      return pages[query.offset === 0 ? 0 : 1]!;
    });
    const listProductVariants = vi.fn(async (_connection, productId) =>
      productId === 2 ? [combination] : [],
    );

    await expect(
      buildPrestaShopMatchTargetIndex(connection, { pageSize: 2 }, fetch, {
        listProductsPage,
        listProductVariants,
      }),
    ).resolves.toEqual({
      productsScanned: 2,
      destinations: [
        {
          productId: 1,
          variantId: null,
          ean: '5701234567899',
          sku: 'SIMPLE-1',
          productName: 'Standardprodukt',
          variantLabel: null,
          active: true,
        },
        {
          productId: 2,
          variantId: 21,
          ean: '5012345678900',
          sku: 'VARIANT-BLUE',
          productName: 'Produkt med varianter',
          variantLabel: 'Farve: Blå',
          active: false,
        },
      ],
    });
    expect(listProductsPage).toHaveBeenCalledTimes(2);
    expect(listProductVariants).toHaveBeenCalledTimes(2);
  });

  it('does not add the parent identifiers when combinations exist', async () => {
    const result = await buildPrestaShopMatchTargetIndex(
      connection,
      { pageSize: 2 },
      fetch,
      {
        listProductsPage: vi.fn(async () => ({ ...pages[0]!, hasMore: false })),
        listProductVariants: vi.fn(async (_connection, productId) =>
          productId === 2 ? [combination] : [],
        ),
      },
    );
    expect(result.destinations).not.toContainEqual(
      expect.objectContaining({ sku: 'PARENT-2' }),
    );
  });

  it('stops when the configured product safety limit is exceeded', async () => {
    await expect(
      buildPrestaShopMatchTargetIndex(
        connection,
        { pageSize: 2, maxProducts: 1 },
        fetch,
        {
          listProductsPage: vi.fn(async () => pages[0]!),
          listProductVariants: vi.fn(),
        },
      ),
    ).rejects.toThrow('sikkerhedsgrænsen');
  });

  it('rejects pagination that claims more data without returning products', async () => {
    await expect(
      buildPrestaShopMatchTargetIndex(connection, { pageSize: 2 }, fetch, {
        listProductsPage: vi.fn(async () => ({
          items: [],
          offset: 0,
          limit: 2,
          hasMore: true,
        })),
        listProductVariants: vi.fn(),
      }),
    ).rejects.toThrow('fortsatte uden produkter');
  });

  it('validates local bounds before making requests', async () => {
    const listProductsPage = vi.fn();
    await expect(
      buildPrestaShopMatchTargetIndex(connection, { pageSize: 101 }, fetch, {
        listProductsPage,
        listProductVariants: vi.fn(),
      }),
    ).rejects.toThrow('mellem 1 og 100');
    expect(listProductsPage).not.toHaveBeenCalled();
  });
});

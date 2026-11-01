import { describe, expect, it, vi } from 'vitest';
import {
  readProductDefaultsByReference,
  readWriteSpikeProductDefaults,
} from './product-defaults.js';

const connection = {
  baseUrl: 'http://localhost:8080',
  apiKey: 'A'.repeat(32),
  languageId: 1,
};

describe('PrestaShop product defaults', () => {
  it('normalizes the manually created test product', async () => {
    const fetchImplementation = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        products: [
          {
            id: 20,
            reference: 'PRODUCTSYNC-WRITE-TEST',
            active: '0',
            price: '0.000000',
            id_category_default: 2,
            id_shop_default: 1,
            id_tax_rules_group: 0,
            state: 1,
            product_type: 'standard',
            visibility: 'both',
            available_for_order: '1',
            show_price: '1',
            name: 'ProductSync Write Test',
            link_rewrite: 'productsync-write-test',
          },
        ],
      }),
    );

    await expect(
      readWriteSpikeProductDefaults(connection, fetchImplementation),
    ).resolves.toEqual({
      id: 20,
      reference: 'PRODUCTSYNC-WRITE-TEST',
      active: false,
      price: '0.000000',
      defaultCategoryId: 2,
      defaultShopId: 1,
      taxRulesGroupId: 0,
      state: true,
      productType: 'standard',
      visibility: 'both',
      availableForOrder: true,
      showPrice: true,
      name: 'ProductSync Write Test',
      linkRewrite: 'productsync-write-test',
    });
  });

  it('rejects ambiguous or malformed product data', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ products: [] }));

    await expect(
      readWriteSpikeProductDefaults(connection, fetchImplementation),
    ).rejects.toThrow('præcis ét ProductSync-testprodukt');
  });

  it('reports invalid field paths without including values', async () => {
    const fetchImplementation = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        products: [
          {
            id: 20,
            reference: 'PRODUCTSYNC-WRITE-TEST',
            active: 'unexpected-secret-value',
          },
        ],
      }),
    );

    const error = await readWriteSpikeProductDefaults(
      connection,
      fetchImplementation,
    ).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain('products.0.active');
    expect((error as Error).message).not.toContain('unexpected-secret-value');
  });

  it('rejects unsafe filter syntax in a generic reference', async () => {
    const fetchImplementation = vi.fn<typeof fetch>();

    await expect(
      readProductDefaultsByReference(
        connection,
        '[ONE|TWO]',
        fetchImplementation,
      ),
    ).rejects.toThrow('referencen var ugyldig');
    expect(fetchImplementation).not.toHaveBeenCalled();
  });
});

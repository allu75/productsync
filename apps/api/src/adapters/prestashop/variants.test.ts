import { describe, expect, it, vi } from 'vitest';
import { listProductVariants, listVariantOptionLookup } from './variants.js';

const connection = {
  baseUrl: 'http://localhost:8080',
  apiKey: 'A'.repeat(32),
  languageId: 1,
};

describe('listProductVariants', () => {
  it('joins combinations, stock and option names', async () => {
    const fetchImplementation = vi.fn<typeof fetch>(async (input) => {
      const url = new URL(input.toString());

      if (url.pathname === '/api/combinations/') {
        return Response.json({
          combinations: [
            {
              id: 1,
              id_product: 1,
              reference: 'demo_1',
              ean13: '',
              price: '0.000000',
              weight: '0.000000',
              associations: {
                product_option_values: [{ id: 1 }, { id: 8 }],
                images: [{ id: 2 }],
              },
            },
          ],
        });
      }

      if (url.pathname === '/api/stock_availables/') {
        return Response.json({
          stock_availables: [{ id_product_attribute: 1, quantity: 300 }],
        });
      }

      if (url.pathname === '/api/product_option_values/') {
        return Response.json({
          product_option_values: [
            { id: 1, id_attribute_group: 1, name: 'S' },
            { id: 8, id_attribute_group: 2, name: 'White' },
          ],
        });
      }

      if (url.pathname === '/api/product_options/') {
        return Response.json({
          product_options: [
            { id: 1, name: 'Size' },
            { id: 2, name: 'Color' },
          ],
        });
      }

      return new Response('', { status: 404 });
    });

    await expect(
      listProductVariants(connection, 1, fetchImplementation),
    ).resolves.toEqual([
      {
        id: 1,
        productId: 1,
        reference: 'demo_1',
        ean13: null,
        priceImpact: '0.000000',
        weightImpact: '0.000000',
        quantity: 300,
        imageIds: [2],
        options: [
          { groupId: 1, groupName: 'Size', valueId: 1, valueName: 'S' },
          {
            groupId: 2,
            groupName: 'Color',
            valueId: 8,
            valueName: 'White',
          },
        ],
      },
    ]);

    const localizedRequests = fetchImplementation.mock.calls
      .map(([input]) => new URL(input.toString()))
      .filter((url) =>
        ['/api/product_option_values/', '/api/product_options/'].includes(
          url.pathname,
        ),
      );
    expect(localizedRequests).toHaveLength(2);
    expect(
      localizedRequests.every(
        (url) => url.searchParams.get('language') === '1',
      ),
    ).toBe(true);
  });

  it('rejects invalid product ids before making requests', async () => {
    const fetchImplementation = vi.fn<typeof fetch>();

    await expect(
      listProductVariants(connection, 0, fetchImplementation),
    ).rejects.toThrow('positivt heltal');
    expect(fetchImplementation).not.toHaveBeenCalled();
  });

  it('treats an empty top-level combination array as no variants', async () => {
    const fetchImplementation = vi.fn<typeof fetch>(async (input) => {
      const url = new URL(input.toString());
      if (url.pathname === '/api/combinations/') {
        return Response.json([]);
      }
      if (url.pathname === '/api/stock_availables/') {
        return Response.json({
          stock_availables: [{ id_product_attribute: 0, quantity: 12 }],
        });
      }
      return new Response('', { status: 404 });
    });

    await expect(
      listProductVariants(connection, 20, fetchImplementation),
    ).resolves.toEqual([]);
    expect(fetchImplementation).toHaveBeenCalledTimes(2);
  });
});

describe('listVariantOptionLookup', () => {
  it('loads the bounded localized option dictionary used before creation', async () => {
    const fetchImplementation = vi.fn<typeof fetch>(async (input) => {
      const url = new URL(input.toString());
      if (url.pathname === '/api/product_option_values/') {
        expect(url.searchParams.get('limit')).toBe('0,1000');
        return Response.json({
          product_option_values: [
            { id: 8, id_attribute_group: 2, name: 'Blue' },
          ],
        });
      }
      if (url.pathname === '/api/product_options/') {
        return Response.json({
          product_options: [{ id: 2, name: 'Color' }],
        });
      }
      return new Response('', { status: 404 });
    });

    await expect(
      listVariantOptionLookup(connection, fetchImplementation),
    ).resolves.toEqual([
      { groupId: 2, groupName: 'Color', valueId: 8, valueName: 'Blue' },
    ]);
  });
});

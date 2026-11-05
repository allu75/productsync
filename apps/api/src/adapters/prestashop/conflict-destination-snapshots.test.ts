import { describe, expect, it, vi } from 'vitest';
import { readConflictDestinationSnapshots } from './conflict-destination-snapshots.js';

const connection = {
  baseUrl: 'http://localhost:8080',
  apiKey: 'A'.repeat(32),
};

describe('readConflictDestinationSnapshots', () => {
  it('reads standard and variant values and adds the variant weight impact', async () => {
    const fetchImplementation = vi.fn<typeof fetch>(async (input) => {
      const url = new URL(input.toString());
      if (url.pathname === '/api/products/') {
        return Response.json({
          products: [
            {
              id: 4,
              ean13: '5700000000001',
              wholesale_price: '125.000000',
              weight: '0.700000',
            },
          ],
        });
      }
      if (url.pathname === '/api/combinations/') {
        return Response.json({
          combinations: [
            {
              id: 17,
              id_product: 4,
              ean13: '5700000000018',
              wholesale_price: '249.950000',
              weight: '0.080000',
            },
          ],
        });
      }
      return new Response('', { status: 404 });
    });

    await expect(
      readConflictDestinationSnapshots(
        connection,
        [
          { productId: 4, variantId: null },
          { productId: 4, variantId: 17 },
        ],
        'kg',
        fetchImplementation,
      ),
    ).resolves.toEqual([
      {
        destination: { productId: 4, variantId: null },
        ean: '5700000000001',
        purchasePrice: '125.000000',
        weightGrams: 700,
      },
      {
        destination: { productId: 4, variantId: 17 },
        ean: '5700000000018',
        purchasePrice: '249.950000',
        weightGrams: 780,
      },
    ]);

    const urls = fetchImplementation.mock.calls.map(
      ([input]) => new URL(input.toString()),
    );
    expect(urls[0]?.searchParams.get('display')).toBe(
      '[id,ean13,wholesale_price,weight]',
    );
    expect(urls[1]?.searchParams.get('display')).toBe(
      '[id,id_product,ean13,wholesale_price,weight]',
    );
  });

  it('supports stores whose configured weight unit is grams', async () => {
    const fetchImplementation = vi.fn<typeof fetch>(async () =>
      Response.json({
        products: [
          {
            id: 4,
            ean13: '',
            wholesale_price: '125.000000',
            weight: '700.000000',
          },
        ],
      }),
    );

    await expect(
      readConflictDestinationSnapshots(
        connection,
        [{ productId: 4, variantId: null }],
        'g',
        fetchImplementation,
      ),
    ).resolves.toEqual([
      {
        destination: { productId: 4, variantId: null },
        ean: null,
        purchasePrice: '125.000000',
        weightGrams: 700,
      },
    ]);
  });

  it('rejects a variant that belongs to another product', async () => {
    const fetchImplementation = vi.fn<typeof fetch>(async (input) => {
      const url = new URL(input.toString());
      return url.pathname === '/api/products/'
        ? Response.json({
            products: [
              {
                id: 4,
                ean13: '',
                wholesale_price: '0.000000',
                weight: '1.000000',
              },
            ],
          })
        : Response.json({
            combinations: [
              {
                id: 17,
                id_product: 5,
                ean13: '',
                wholesale_price: '0.000000',
                weight: '0.000000',
              },
            ],
          });
    });

    await expect(
      readConflictDestinationSnapshots(
        connection,
        [{ productId: 4, variantId: 17 }],
        'kg',
        fetchImplementation,
      ),
    ).rejects.toThrow('tilhører ikke produkt 4');
  });

  it('bounds the request and returns an empty result without HTTP calls', async () => {
    const fetchImplementation = vi.fn<typeof fetch>();
    await expect(
      readConflictDestinationSnapshots(
        connection,
        [],
        'kg',
        fetchImplementation,
      ),
    ).resolves.toEqual([]);
    expect(fetchImplementation).not.toHaveBeenCalled();

    const destinations = Array.from({ length: 201 }, (_, index) => ({
      productId: index + 1,
      variantId: null,
    }));
    await expect(
      readConflictDestinationSnapshots(
        connection,
        destinations,
        'kg',
        fetchImplementation,
      ),
    ).rejects.toThrow('højst genlæses 200');
    expect(fetchImplementation).not.toHaveBeenCalled();
  });
});

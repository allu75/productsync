import { describe, expect, it, vi } from 'vitest';
import {
  listProducts,
  listProductsPage,
  verifyPrestaShopConnection,
} from './client.js';

const connection = {
  baseUrl: 'http://localhost:8080',
  apiKey: 'A'.repeat(32),
  languageId: 1,
};

describe('verifyPrestaShopConnection', () => {
  it('accepts an API root that exposes products', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(
          '<prestashop><api><products get="true" /></api></prestashop>',
          { status: 200 },
        ),
      );

    await expect(
      verifyPrestaShopConnection(connection, fetchImplementation),
    ).resolves.toBeUndefined();

    expect(fetchImplementation).toHaveBeenCalledOnce();
    expect(fetchImplementation.mock.calls[0]?.[0].toString()).toBe(
      'http://localhost:8080/api/',
    );
  });

  it('rejects a key without product access', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('<prestashop><api /></prestashop>'));

    await expect(
      verifyPrestaShopConnection(connection, fetchImplementation),
    ).rejects.toThrow('ikke adgang til products');
  });

  it('reports an HTTP error without exposing the key', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('', { status: 401 }));

    await expect(
      verifyPrestaShopConnection(connection, fetchImplementation),
    ).rejects.toMatchObject({
      kind: 'authentication',
      status: 401,
      retryable: false,
    });

    await expect(
      verifyPrestaShopConnection(connection, fetchImplementation),
    ).rejects.not.toThrow(connection.apiKey);
  });
});

describe('listProducts', () => {
  it('normalizes a limited product list', async () => {
    const fetchImplementation = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        products: [
          {
            id: 1,
            reference: 'demo_1',
            ean13: '',
            price: '23.900000',
            active: '1',
            name: 'Hummingbird printed t-shirt',
          },
        ],
      }),
    );

    await expect(
      listProducts(connection, 1, fetchImplementation),
    ).resolves.toEqual([
      {
        id: 1,
        reference: 'demo_1',
        ean13: null,
        price: '23.900000',
        active: true,
        name: 'Hummingbird printed t-shirt',
      },
    ]);

    const requestedUrl = new URL(
      fetchImplementation.mock.calls[0]?.[0].toString() ?? '',
    );
    expect(requestedUrl.searchParams.get('limit')).toBe('0,1');
    expect(requestedUrl.searchParams.get('output_format')).toBe('JSON');
    expect(requestedUrl.searchParams.get('language')).toBe('1');
  });

  it('builds a paginated exact reference filter', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ products: [] }));

    const page = await listProductsPage(
      connection,
      { offset: 10, limit: 5, reference: 'SKU-100' },
      fetchImplementation,
    );
    const requestedUrl = new URL(
      fetchImplementation.mock.calls[0]?.[0].toString() ?? '',
    );

    expect(requestedUrl.searchParams.get('limit')).toBe('10,5');
    expect(requestedUrl.searchParams.get('filter[reference]')).toBe(
      '[SKU-100]',
    );
    expect(page).toEqual({ items: [], offset: 10, limit: 5, hasMore: false });
  });

  it('accepts PrestaShop 9.2.1 empty-filter response as an empty page', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json([]));

    await expect(
      listProductsPage(
        connection,
        { reference: 'MISSING-SKU' },
        fetchImplementation,
      ),
    ).resolves.toEqual({ items: [], offset: 0, limit: 25, hasMore: false });
  });

  it('rejects filter syntax characters before making a request', async () => {
    const fetchImplementation = vi.fn<typeof fetch>();

    await expect(
      listProductsPage(
        connection,
        { reference: '[SKU-1|SKU-2]' },
        fetchImplementation,
      ),
    ).rejects.toThrow('ugyldige');
    expect(fetchImplementation).not.toHaveBeenCalled();
  });

  it('rejects an unknown product response format', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ products: [{ id: '1' }] }));

    await expect(
      listProducts(connection, 1, fetchImplementation),
    ).rejects.toThrow('objekt med nøglerne products');
  });

  it('does not treat a non-empty top-level array as an empty result', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json([{ id: 1 }]));

    await expect(
      listProducts(connection, 1, fetchImplementation),
    ).rejects.toThrow('topniveau-array med 1 elementer');
  });
});

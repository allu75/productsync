import { describe, expect, it, vi } from 'vitest';
import { listProducts, verifyPrestaShopConnection } from './client.js';

const connection = {
  baseUrl: 'http://localhost:8080',
  apiKey: 'A'.repeat(32),
};

describe('verifyPrestaShopConnection', () => {
  it('accepts an API root that exposes products', async () => {
    const fetchImplementation = vi.fn<typeof fetch>().mockResolvedValue(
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
    ).rejects.toThrow('HTTP-status 401');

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
    expect(requestedUrl.searchParams.get('limit')).toBe('1');
    expect(requestedUrl.searchParams.get('output_format')).toBe('JSON');
  });

  it('rejects an unknown product response format', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ products: [{ id: '1' }] }));

    await expect(
      listProducts(connection, 1, fetchImplementation),
    ).rejects.toThrow('ukendt dataformat');
  });
});

import { describe, expect, it, vi } from 'vitest';
import { getProductCatalogContext } from './catalog-context.js';

const connection = {
  baseUrl: 'http://localhost:8080',
  apiKey: 'A'.repeat(32),
  languageId: 1,
};

describe('getProductCatalogContext', () => {
  it('joins categories, manufacturer and supplier', async () => {
    const fetchImplementation = vi.fn<typeof fetch>(async (input) => {
      const path = new URL(input.toString()).pathname;

      if (path === '/api/products/1') {
        return Response.json({
          product: {
            id_category_default: 4,
            id_manufacturer: 1,
            id_supplier: 1,
            associations: {
              categories: [{ id: 2 }, { id: 3 }, { id: 4 }],
            },
          },
        });
      }

      if (path === '/api/categories/') {
        return Response.json({
          categories: [
            { id: 2, id_parent: 1, active: '1', name: 'Home' },
            { id: 3, id_parent: 2, active: '1', name: 'Clothes' },
            { id: 4, id_parent: 3, active: '1', name: 'Men' },
          ],
        });
      }

      if (path === '/api/manufacturers/') {
        return Response.json({
          manufacturers: [{ id: 1, active: '1', name: 'Studio Design' }],
        });
      }

      if (path === '/api/suppliers/') {
        return Response.json({
          suppliers: [{ id: 1, active: '1', name: 'Fashion supplier' }],
        });
      }

      return new Response('', { status: 404 });
    });

    const context = await getProductCatalogContext(
      connection,
      1,
      fetchImplementation,
    );

    expect(context.categories).toHaveLength(3);
    expect(
      context.categories.find((category) => category.isDefault)?.name,
    ).toBe('Men');
    expect(context.manufacturer?.name).toBe('Studio Design');
    expect(context.supplier?.name).toBe('Fashion supplier');
    const categoryRequest = fetchImplementation.mock.calls
      .map(([input]) => new URL(input.toString()))
      .find((url) => url.pathname === '/api/categories/');
    expect(categoryRequest?.searchParams.get('language')).toBe('1');
  });

  it('preserves missing manufacturer and supplier as null', async () => {
    const fetchImplementation = vi.fn<typeof fetch>(async (input) => {
      const path = new URL(input.toString()).pathname;

      if (path === '/api/products/2') {
        return Response.json({
          product: {
            id_category_default: 2,
            id_manufacturer: 0,
            id_supplier: 0,
            associations: { categories: [{ id: 2 }] },
          },
        });
      }

      if (path === '/api/categories/') {
        return Response.json({
          categories: [{ id: 2, id_parent: 1, active: '1', name: 'Home' }],
        });
      }

      return new Response('', { status: 404 });
    });

    const context = await getProductCatalogContext(
      connection,
      2,
      fetchImplementation,
    );

    expect(context.manufacturer).toBeNull();
    expect(context.supplier).toBeNull();
    expect(fetchImplementation).toHaveBeenCalledTimes(2);
  });
});

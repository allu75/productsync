import { describe, expect, it, vi } from 'vitest';
import { runProductCreateSpike } from './product-create-spike.js';

const connection = {
  baseUrl: 'http://localhost:8080',
  apiKey: 'W'.repeat(32),
  languageId: 1,
};
const options = { shopId: 1, categoryId: 2, taxRulesGroupId: 0 };

function versionResponse(version = '9.2.1'): Response {
  return new Response('<prestashop />', {
    headers: { 'PSWS-Version': version },
  });
}

function createdProductResponse(active = '0'): Response {
  return Response.json({
    products: [
      {
        id: 21,
        reference: 'PRODUCTSYNC-CREATE-TEST',
        active,
        price: '0.000000',
        id_category_default: 2,
        id_shop_default: 1,
        id_tax_rules_group: 0,
        state: 1,
        product_type: 'standard',
        visibility: 'none',
        available_for_order: '0',
        show_price: '0',
        name: 'ProductSync Create Test',
        link_rewrite: 'productsync-create-test',
      },
    ],
  });
}

describe('PrestaShop product create spike', () => {
  it('creates once and verifies the restricted draft', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(versionResponse())
      .mockResolvedValueOnce(Response.json({ products: [] }))
      .mockResolvedValueOnce(new Response('<prestashop />', { status: 201 }))
      .mockResolvedValueOnce(createdProductResponse());

    await expect(
      runProductCreateSpike(connection, options, fetchImplementation),
    ).resolves.toEqual({
      productId: 21,
      reference: 'PRODUCTSYNC-CREATE-TEST',
      verifiedAsRestrictedDraft: true,
    });

    const postCall = fetchImplementation.mock.calls.find(
      ([, init]) => init?.method === 'POST',
    );
    expect(postCall).toBeDefined();
    expect(String(postCall?.[1]?.body)).toContain(
      '<reference><![CDATA[PRODUCTSYNC-CREATE-TEST]]></reference>',
    );
  });

  it('does not POST when the fixed reference already exists', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(versionResponse())
      .mockResolvedValueOnce(
        Response.json({
          products: [
            {
              id: 21,
              reference: 'PRODUCTSYNC-CREATE-TEST',
              ean13: '',
              price: '0.000000',
              active: '0',
              name: 'ProductSync Create Test',
            },
          ],
        }),
      );

    await expect(
      runProductCreateSpike(connection, options, fetchImplementation),
    ).rejects.toThrow('testreferencen allerede findes');
    expect(fetchImplementation).toHaveBeenCalledTimes(2);
  });

  it('reports a created product that violates the draft policy', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(versionResponse())
      .mockResolvedValueOnce(Response.json({ products: [] }))
      .mockResolvedValueOnce(new Response('<prestashop />', { status: 201 }))
      .mockResolvedValueOnce(createdProductResponse('1'));

    await expect(
      runProductCreateSpike(connection, options, fetchImplementation),
    ).rejects.toThrow('kunne ikke verificeres');
  });
});

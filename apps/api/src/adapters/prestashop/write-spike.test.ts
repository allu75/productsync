import { describe, expect, it, vi } from 'vitest';
import {
  buildDescriptionPatchXml,
  runReversibleDescriptionWriteSpike,
} from './write-spike.js';

const connection = {
  baseUrl: 'http://localhost:8080',
  apiKey: 'W'.repeat(32),
  languageId: 1,
};

function productResponse(descriptionShort: string, active = '0'): Response {
  return Response.json({
    products: [
      {
        id: 20,
        reference: 'PRODUCTSYNC-WRITE-TEST',
        active,
        description_short: descriptionShort,
      },
    ],
  });
}

function versionResponse(version = '9.2.1'): Response {
  return new Response('<prestashop />', {
    headers: { 'PSWS-Version': version },
  });
}

describe('reversible PrestaShop write spike', () => {
  it('uses minimal localized XML and protects CDATA', () => {
    expect(buildDescriptionPatchXml(20, 1, 'Test ]]> value')).toContain(
      '<product><id>20</id><description_short><language id="1"><![CDATA[Test ]]]]><![CDATA[> value]]></language></description_short></product>',
    );
  });

  it('verifies a temporary value and restores the original value', async () => {
    let currentValue = 'Original';
    const fetchImplementation = vi.fn<typeof fetch>(async (url, init) => {
      const requestedUrl =
        url instanceof Request ? new URL(url.url) : new URL(url);

      if (requestedUrl.pathname === '/api/') {
        return versionResponse();
      }

      if (init?.method === 'PATCH') {
        const body = String(init.body);
        currentValue = body.includes('Temporary') ? 'Temporary' : 'Original';
        return new Response('', { status: 200 });
      }

      return productResponse(currentValue);
    });

    await expect(
      runReversibleDescriptionWriteSpike(
        connection,
        'Temporary',
        fetchImplementation,
      ),
    ).resolves.toEqual({
      productId: 20,
      temporaryValueVerified: true,
      originalValueRestored: true,
    });

    const patchCalls = fetchImplementation.mock.calls.filter(
      ([, init]) => init?.method === 'PATCH',
    );
    expect(patchCalls).toHaveLength(2);
    expect(currentValue).toBe('Original');
  });

  it('refuses to modify an active product', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(versionResponse())
      .mockResolvedValue(productResponse('Original', '1'));

    await expect(
      runReversibleDescriptionWriteSpike(
        connection,
        'Temporary',
        fetchImplementation,
      ),
    ).rejects.toThrow('inaktivt produkt');
    expect(fetchImplementation).toHaveBeenCalledTimes(2);
  });

  it('stops if the product changes between the two reads', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(versionResponse())
      .mockResolvedValueOnce(productResponse('Original'))
      .mockResolvedValueOnce(productResponse('Changed elsewhere'));

    await expect(
      runReversibleDescriptionWriteSpike(
        connection,
        'Temporary',
        fetchImplementation,
      ),
    ).rejects.toThrow('ændret efter første læsning');
    expect(fetchImplementation).toHaveBeenCalledTimes(3);
  });

  it('does not read or patch a product on an unverified version', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(versionResponse('9.2.2'));

    await expect(
      runReversibleDescriptionWriteSpike(
        connection,
        'Temporary',
        fetchImplementation,
      ),
    ).rejects.toThrow('Skrivning er blokeret');
    expect(fetchImplementation).toHaveBeenCalledOnce();
  });
});

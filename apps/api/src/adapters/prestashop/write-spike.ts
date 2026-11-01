import { z } from 'zod';
import type { PrestaShopConnection } from './client.js';
import { requestPrestaShop } from './request.js';
import { requireVerifiedPrestaShopWriteVersion } from './version.js';

export const WRITE_SPIKE_REFERENCE = 'PRODUCTSYNC-WRITE-TEST';

const writeSpikeProductResponseSchema = z.object({
  products: z.array(
    z.object({
      id: z.number().int().positive(),
      reference: z.literal(WRITE_SPIKE_REFERENCE),
      active: z.enum(['0', '1']),
      description_short: z.string(),
    }),
  ),
});

interface WriteSpikeProduct {
  id: number;
  active: boolean;
  descriptionShort: string;
}

export interface ReversibleWriteSpikeResult {
  productId: number;
  temporaryValueVerified: boolean;
  originalValueRestored: boolean;
}

async function readWriteSpikeProduct(
  connection: PrestaShopConnection,
  fetchImplementation: typeof fetch,
): Promise<WriteSpikeProduct> {
  const url = new URL('/api/products/', connection.baseUrl);
  url.searchParams.set('display', '[id,reference,active,description_short]');
  url.searchParams.set('filter[reference]', `[${WRITE_SPIKE_REFERENCE}]`);
  url.searchParams.set('language', String(connection.languageId));
  url.searchParams.set('output_format', 'JSON');

  const response = await requestPrestaShop(
    connection,
    url,
    { headers: { Accept: 'application/json' } },
    fetchImplementation,
  );
  const parsed = writeSpikeProductResponseSchema.safeParse(
    await response.json(),
  );

  if (!parsed.success || parsed.data.products.length !== 1) {
    throw new Error(
      'Skrive-spiket kræver præcis ét dedikeret ProductSync-testprodukt.',
    );
  }

  const product = parsed.data.products[0];

  if (!product) {
    throw new Error(
      'Skrive-spiket kræver præcis ét dedikeret ProductSync-testprodukt.',
    );
  }

  return {
    id: product.id,
    active: product.active === '1',
    descriptionShort: product.description_short,
  };
}

function escapeCdata(value: string): string {
  return value.replaceAll(']]>', ']]]]><![CDATA[>');
}

export function buildDescriptionPatchXml(
  productId: number,
  languageId: number,
  descriptionShort: string,
): string {
  return `<?xml version="1.0" encoding="UTF-8"?><prestashop xmlns:xlink="http://www.w3.org/1999/xlink"><product><id>${productId}</id><description_short><language id="${languageId}"><![CDATA[${escapeCdata(descriptionShort)}]]></language></description_short></product></prestashop>`;
}

async function patchDescriptionShort(
  connection: PrestaShopConnection,
  productId: number,
  descriptionShort: string,
  fetchImplementation: typeof fetch,
): Promise<void> {
  const url = new URL(`/api/products/${productId}`, connection.baseUrl);
  await requestPrestaShop(
    connection,
    url,
    {
      method: 'PATCH',
      headers: {
        Accept: 'application/xml',
        'Content-Type': 'application/xml',
      },
      body: buildDescriptionPatchXml(
        productId,
        connection.languageId,
        descriptionShort,
      ),
    },
    fetchImplementation,
  );
}

export async function runReversibleDescriptionWriteSpike(
  connection: PrestaShopConnection,
  temporaryValue: string,
  fetchImplementation: typeof fetch = fetch,
): Promise<ReversibleWriteSpikeResult> {
  if (!temporaryValue.trim()) {
    throw new Error('Den midlertidige testbeskrivelse må ikke være tom.');
  }

  await requireVerifiedPrestaShopWriteVersion(connection, fetchImplementation);

  const original = await readWriteSpikeProduct(connection, fetchImplementation);

  if (original.active) {
    throw new Error('Skrive-spiket må kun anvendes på et inaktivt produkt.');
  }

  if (original.descriptionShort === temporaryValue) {
    throw new Error('Testbeskrivelsen skal være forskellig fra før-værdien.');
  }

  const preflight = await readWriteSpikeProduct(
    connection,
    fetchImplementation,
  );

  if (
    preflight.id !== original.id ||
    preflight.active ||
    preflight.descriptionShort !== original.descriptionShort
  ) {
    throw new Error(
      'Testproduktet blev ændret efter første læsning; skrivningen blev stoppet.',
    );
  }

  try {
    await patchDescriptionShort(
      connection,
      original.id,
      temporaryValue,
      fetchImplementation,
    );
    const changed = await readWriteSpikeProduct(
      connection,
      fetchImplementation,
    );
    const temporaryValueVerified = changed.descriptionShort === temporaryValue;

    if (!temporaryValueVerified) {
      throw new Error('PrestaShop bekræftede ikke den midlertidige ændring.');
    }
  } finally {
    await patchDescriptionShort(
      connection,
      original.id,
      original.descriptionShort,
      fetchImplementation,
    );
  }

  const restored = await readWriteSpikeProduct(connection, fetchImplementation);
  const originalValueRestored =
    restored.descriptionShort === original.descriptionShort;

  if (!originalValueRestored) {
    throw new Error('Den oprindelige testbeskrivelse blev ikke gendannet.');
  }

  return {
    productId: original.id,
    temporaryValueVerified: true,
    originalValueRestored,
  };
}

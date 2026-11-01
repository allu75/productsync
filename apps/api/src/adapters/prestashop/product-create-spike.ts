import type { PrestaShopConnection } from './client.js';
import { listProductsPage } from './client.js';
import { buildDraftProductCreationXml } from './product-creation-plan.js';
import { readProductDefaultsByReference } from './product-defaults.js';
import { requestPrestaShop } from './request.js';
import { requireVerifiedPrestaShopWriteVersion } from './version.js';

export const CREATE_SPIKE_REFERENCE = 'PRODUCTSYNC-CREATE-TEST';

export interface ProductCreateSpikeOptions {
  shopId: number;
  categoryId: number;
  taxRulesGroupId: number;
}

export interface ProductCreateSpikeResult {
  productId: number;
  reference: string;
  verifiedAsRestrictedDraft: boolean;
}

export async function runProductCreateSpike(
  connection: PrestaShopConnection,
  options: ProductCreateSpikeOptions,
  fetchImplementation: typeof fetch = fetch,
): Promise<ProductCreateSpikeResult> {
  await requireVerifiedPrestaShopWriteVersion(connection, fetchImplementation);

  const existing = await listProductsPage(
    connection,
    { reference: CREATE_SPIKE_REFERENCE, limit: 2 },
    fetchImplementation,
  );

  if (existing.items.length !== 0) {
    throw new Error(
      'Oprettelsesspiket blev stoppet, fordi testreferencen allerede findes.',
    );
  }

  const xml = buildDraftProductCreationXml({
    languageId: connection.languageId,
    shopId: options.shopId,
    categoryId: options.categoryId,
    taxRulesGroupId: options.taxRulesGroupId,
    productType: 'standard',
    reference: CREATE_SPIKE_REFERENCE,
    name: 'ProductSync Create Test',
    linkRewrite: 'productsync-create-test',
  });

  await requestPrestaShop(
    connection,
    new URL('/api/products', connection.baseUrl),
    {
      method: 'POST',
      headers: {
        Accept: 'application/xml',
        'Content-Type': 'application/xml',
      },
      body: xml,
    },
    fetchImplementation,
  );

  const created = await readProductDefaultsByReference(
    connection,
    CREATE_SPIKE_REFERENCE,
    fetchImplementation,
  );
  const verifiedAsRestrictedDraft =
    !created.active &&
    Number(created.price) === 0 &&
    created.defaultCategoryId === options.categoryId &&
    created.defaultShopId === options.shopId &&
    created.taxRulesGroupId === options.taxRulesGroupId &&
    created.state &&
    created.productType === 'standard' &&
    created.visibility === 'none' &&
    !created.availableForOrder &&
    !created.showPrice &&
    created.name === 'ProductSync Create Test' &&
    created.linkRewrite === 'productsync-create-test';

  if (!verifiedAsRestrictedDraft) {
    throw new Error(
      'PrestaShop oprettede produktet, men kladdepolitikken kunne ikke verificeres.',
    );
  }

  return {
    productId: created.id,
    reference: created.reference,
    verifiedAsRestrictedDraft,
  };
}

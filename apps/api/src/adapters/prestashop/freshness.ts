import { z } from 'zod';
import type { ChangePlanApproval } from '../../planning/change-plan-approval.js';
import type {
  ChangePlan,
  PlannedFieldUpdate,
} from '../../planning/change-plan.js';
import {
  checkApprovedPlanBeforeWrite,
  type CurrentDestinationValue,
  type PreWriteCheck,
} from '../../planning/pre-write-check.js';
import type { PrestaShopConnection } from './client.js';
import { requestPrestaShop } from './request.js';

const productDescriptionResponseSchema = z.object({
  products: z.array(
    z.object({
      id: z.number().int().positive(),
      description: z.string(),
    }),
  ),
});

export class PrestaShopFreshnessFieldUnsupportedError extends Error {
  readonly code = 'PRESTASHOP_FRESHNESS_FIELD_UNSUPPORTED';

  constructor(update: PlannedFieldUpdate) {
    const target =
      update.destination.variantId === null ? 'produkt' : 'kombination';
    super(
      `Friskhedskontrol af feltet "${update.field}" på ${target} understøttes endnu ikke.`,
    );
    this.name = 'PrestaShopFreshnessFieldUnsupportedError';
  }
}

function isSupportedDescriptionUpdate(update: PlannedFieldUpdate): boolean {
  return (
    update.field === 'description' && update.destination.variantId === null
  );
}

export async function readPrestaShopProductDescription(
  connection: PrestaShopConnection,
  productId: number,
  fetchImplementation: typeof fetch,
): Promise<string> {
  const url = new URL('/api/products/', connection.baseUrl);
  url.searchParams.set('display', '[id,description]');
  url.searchParams.set('filter[id]', `[${productId}]`);
  url.searchParams.set('language', String(connection.languageId));
  url.searchParams.set('output_format', 'JSON');

  const response = await requestPrestaShop(
    connection,
    url,
    { headers: { Accept: 'application/json' } },
    fetchImplementation,
  );
  const parsed = productDescriptionResponseSchema.safeParse(
    await response.json(),
  );

  const product = parsed.success ? parsed.data.products[0] : undefined;
  if (
    !parsed.success ||
    parsed.data.products.length !== 1 ||
    product?.id !== productId
  ) {
    throw new Error(
      `PrestaShop returnerede et ukendt beskrivelsesformat for produkt ${productId}.`,
    );
  }

  return product.description;
}

export async function readCurrentPrestaShopValues(
  connection: PrestaShopConnection,
  updates: PlannedFieldUpdate[],
  fetchImplementation: typeof fetch = fetch,
): Promise<CurrentDestinationValue[]> {
  const unsupported = updates.find(
    (update) => !isSupportedDescriptionUpdate(update),
  );
  if (unsupported) {
    throw new PrestaShopFreshnessFieldUnsupportedError(unsupported);
  }

  const productIds = [
    ...new Set(updates.map((update) => update.destination.productId)),
  ];
  const descriptions = await Promise.all(
    productIds.map(async (productId) => ({
      productId,
      value: await readPrestaShopProductDescription(
        connection,
        productId,
        fetchImplementation,
      ),
    })),
  );

  return descriptions.map(({ productId, value }) => ({
    destination: { productId, variantId: null },
    field: 'description',
    value,
  }));
}

export async function checkApprovedPlanAgainstPrestaShop(input: {
  connection: PrestaShopConnection;
  plan: ChangePlan;
  approval: ChangePlanApproval;
  checkedAt: string;
  fetchImplementation?: typeof fetch;
}): Promise<PreWriteCheck> {
  const currentValues = await readCurrentPrestaShopValues(
    input.connection,
    input.plan.updates,
    input.fetchImplementation,
  );

  return checkApprovedPlanBeforeWrite({
    plan: input.plan,
    approval: input.approval,
    currentValues,
    checkedAt: input.checkedAt,
  });
}

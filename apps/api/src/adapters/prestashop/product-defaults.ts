import { z } from 'zod';
import type { PrestaShopConnection } from './client.js';
import { requestPrestaShop } from './request.js';
import { WRITE_SPIKE_REFERENCE } from './write-spike.js';

const booleanStringSchema = z.enum(['0', '1']);
const productStateSchema = z.union([
  booleanStringSchema,
  z.literal(0),
  z.literal(1),
]);
const productDefaultsResponseSchema = z.object({
  products: z.array(
    z.object({
      id: z.number().int().positive(),
      reference: z.string().min(1).max(64),
      active: booleanStringSchema,
      price: z.string(),
      id_category_default: z.number().int().positive(),
      id_shop_default: z.number().int().positive(),
      id_tax_rules_group: z.number().int().nonnegative(),
      state: productStateSchema,
      product_type: z.string(),
      visibility: z.string(),
      available_for_order: booleanStringSchema,
      show_price: booleanStringSchema,
      name: z.string(),
      link_rewrite: z.string(),
    }),
  ),
});

export interface PrestaShopProductDefaults {
  id: number;
  reference: string;
  active: boolean;
  price: string;
  defaultCategoryId: number;
  defaultShopId: number;
  taxRulesGroupId: number;
  state: boolean;
  productType: string;
  visibility: string;
  availableForOrder: boolean;
  showPrice: boolean;
  name: string;
  linkRewrite: string;
}

export async function readProductDefaultsByReference(
  connection: PrestaShopConnection,
  reference: string,
  fetchImplementation: typeof fetch = fetch,
): Promise<PrestaShopProductDefaults> {
  if (
    !reference ||
    ['[', ']', '|', ',', '%'].some((value) => reference.includes(value))
  ) {
    throw new Error('Produktreferencen var ugyldig.');
  }

  const url = new URL('/api/products/', connection.baseUrl);
  url.searchParams.set(
    'display',
    '[id,reference,active,price,id_category_default,id_shop_default,id_tax_rules_group,state,product_type,visibility,available_for_order,show_price,name,link_rewrite]',
  );
  url.searchParams.set('filter[reference]', `[${reference}]`);
  url.searchParams.set('language', String(connection.languageId));
  url.searchParams.set('output_format', 'JSON');

  const response = await requestPrestaShop(
    connection,
    url,
    { headers: { Accept: 'application/json' } },
    fetchImplementation,
  );
  const parsed = productDefaultsResponseSchema.safeParse(await response.json());

  if (!parsed.success) {
    const invalidPaths = [
      ...new Set(parsed.error.issues.map(({ path }) => path.join('.'))),
    ];
    throw new Error(
      `PrestaShop-testproduktet havde uventede felttyper ved: ${invalidPaths.join(', ')}.`,
    );
  }

  if (parsed.data.products.length !== 1) {
    throw new Error(
      'PrestaShop returnerede ikke præcis ét ProductSync-testprodukt.',
    );
  }

  const product = parsed.data.products[0];

  if (!product || product.reference !== reference) {
    throw new Error(
      'PrestaShop returnerede ikke præcis ét gyldigt ProductSync-testprodukt.',
    );
  }

  return {
    id: product.id,
    reference: product.reference,
    active: product.active === '1',
    price: product.price,
    defaultCategoryId: product.id_category_default,
    defaultShopId: product.id_shop_default,
    taxRulesGroupId: product.id_tax_rules_group,
    state: product.state === '1' || product.state === 1,
    productType: product.product_type,
    visibility: product.visibility,
    availableForOrder: product.available_for_order === '1',
    showPrice: product.show_price === '1',
    name: product.name,
    linkRewrite: product.link_rewrite,
  };
}

export async function readWriteSpikeProductDefaults(
  connection: PrestaShopConnection,
  fetchImplementation: typeof fetch = fetch,
): Promise<PrestaShopProductDefaults> {
  return readProductDefaultsByReference(
    connection,
    WRITE_SPIKE_REFERENCE,
    fetchImplementation,
  );
}

import { z } from 'zod';
import { requestPrestaShop } from './request.js';

export interface PrestaShopCredentials {
  baseUrl: string;
  apiKey: string;
}

export interface PrestaShopConnection extends PrestaShopCredentials {
  languageId: number;
}

const productListResponseSchema = z.object({
  products: z.array(
    z.object({
      id: z.number().int().positive(),
      reference: z.string(),
      ean13: z.string(),
      price: z.string().regex(/^\d+(?:\.\d+)?$/),
      active: z.enum(['0', '1']),
      name: z.string(),
    }),
  ),
});

const productPageQuerySchema = z.object({
  offset: z.number().int().nonnegative().default(0),
  limit: z.number().int().min(1).max(100).default(25),
  reference: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .refine(
      (value) =>
        !['[', ']', '|', ',', '%'].some((character) =>
          value.includes(character),
        ),
    )
    .optional(),
});

export interface PrestaShopProductSummary {
  id: number;
  reference: string | null;
  ean13: string | null;
  price: string;
  active: boolean;
  name: string;
}

export interface PrestaShopProductPageQuery {
  offset?: number;
  limit?: number;
  reference?: string;
}

export interface PrestaShopProductPage {
  items: PrestaShopProductSummary[];
  offset: number;
  limit: number;
  hasMore: boolean;
}

export async function verifyPrestaShopConnection(
  connection: PrestaShopConnection,
  fetchImplementation: typeof fetch = fetch,
): Promise<void> {
  const apiUrl = new URL('/api/', connection.baseUrl);
  const response = await requestPrestaShop(
    connection,
    apiUrl,
    { headers: { Accept: 'application/xml' } },
    fetchImplementation,
  );
  const body = await response.text();

  if (!body.includes('<products')) {
    throw new Error(
      'PrestaShop Webservice svarede, men nøglen har ikke adgang til products.',
    );
  }
}

export async function listProducts(
  connection: PrestaShopConnection,
  limit = 1,
  fetchImplementation: typeof fetch = fetch,
): Promise<PrestaShopProductSummary[]> {
  return (await listProductsPage(connection, { limit }, fetchImplementation))
    .items;
}

export async function listProductsPage(
  connection: PrestaShopConnection,
  query: PrestaShopProductPageQuery = {},
  fetchImplementation: typeof fetch = fetch,
): Promise<PrestaShopProductPage> {
  const parsedQuery = productPageQuerySchema.safeParse(query);

  if (!parsedQuery.success) {
    throw new Error('Produktlistens side- eller filterværdier var ugyldige.');
  }

  const { offset, limit, reference } = parsedQuery.data;
  const apiUrl = new URL('/api/products/', connection.baseUrl);
  apiUrl.searchParams.set('display', '[id,reference,name,ean13,price,active]');
  apiUrl.searchParams.set('limit', `${offset},${limit}`);
  apiUrl.searchParams.set('output_format', 'JSON');
  apiUrl.searchParams.set('language', String(connection.languageId));

  if (reference) {
    apiUrl.searchParams.set('filter[reference]', `[${reference}]`);
  }

  const response = await requestPrestaShop(
    connection,
    apiUrl,
    { headers: { Accept: 'application/json' } },
    fetchImplementation,
  );
  const parsedResponse = productListResponseSchema.safeParse(
    await response.json(),
  );

  if (!parsedResponse.success) {
    throw new Error('PrestaShop-produktlisten havde et ukendt dataformat.');
  }

  const items = parsedResponse.data.products.map((product) => ({
    id: product.id,
    reference: product.reference || null,
    ean13: product.ean13 || null,
    price: product.price,
    active: product.active === '1',
    name: product.name,
  }));

  return {
    items,
    offset,
    limit,
    hasMore: items.length === limit,
  };
}

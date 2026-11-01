import { z } from 'zod';
import type { PrestaShopConnection } from './client.js';

const productContextResponseSchema = z.object({
  product: z.object({
    id_category_default: z.number().int().positive(),
    id_manufacturer: z.number().int().nonnegative(),
    id_supplier: z.number().int().nonnegative(),
    associations: z.object({
      categories: z.array(z.object({ id: z.number().int().positive() })),
    }),
  }),
});

const categoryResponseSchema = z.object({
  categories: z.array(
    z.object({
      id: z.number().int().positive(),
      id_parent: z.number().int().nonnegative(),
      active: z.enum(['0', '1']),
      name: z.string(),
    }),
  ),
});

const partySchema = z.object({
  id: z.number().int().positive(),
  active: z.enum(['0', '1']),
  name: z.string(),
});

const manufacturerResponseSchema = z.object({
  manufacturers: z.array(partySchema),
});

const supplierResponseSchema = z.object({
  suppliers: z.array(partySchema),
});

export interface PrestaShopCategorySummary {
  id: number;
  parentId: number | null;
  name: string;
  active: boolean;
  isDefault: boolean;
}

export interface PrestaShopPartySummary {
  id: number;
  name: string;
  active: boolean;
}

export interface PrestaShopProductCatalogContext {
  categories: PrestaShopCategorySummary[];
  manufacturer: PrestaShopPartySummary | null;
  supplier: PrestaShopPartySummary | null;
}

function authorizationHeader(apiKey: string): string {
  return `Basic ${Buffer.from(`${apiKey}:`).toString('base64')}`;
}

async function fetchJson(
  url: URL,
  connection: PrestaShopConnection,
  fetchImplementation: typeof fetch,
): Promise<unknown> {
  const response = await fetchImplementation(url, {
    headers: {
      Accept: 'application/json',
      Authorization: authorizationHeader(connection.apiKey),
    },
  });

  if (!response.ok) {
    throw new Error(
      `PrestaShop Webservice svarede med HTTP-status ${response.status}.`,
    );
  }

  return response.json();
}

function listUrl(
  connection: PrestaShopConnection,
  resource: string,
  display: string,
  ids: number[],
): URL {
  const url = new URL(`/api/${resource}/`, connection.baseUrl);
  url.searchParams.set('display', display);
  url.searchParams.set('filter[id]', `[${ids.join('|')}]`);
  url.searchParams.set('output_format', 'JSON');
  return url;
}

export async function getProductCatalogContext(
  connection: PrestaShopConnection,
  productId: number,
  fetchImplementation: typeof fetch = fetch,
): Promise<PrestaShopProductCatalogContext> {
  if (!Number.isInteger(productId) || productId < 1) {
    throw new Error('Produkt-id skal være et positivt heltal.');
  }

  const productUrl = new URL(`/api/products/${productId}`, connection.baseUrl);
  productUrl.searchParams.set('output_format', 'JSON');
  const productResult = productContextResponseSchema.safeParse(
    await fetchJson(productUrl, connection, fetchImplementation),
  );

  if (!productResult.success) {
    throw new Error('PrestaShop returnerede et ukendt produktkontekstformat.');
  }

  const product = productResult.data.product;
  const categoryIds = product.associations.categories.map(({ id }) => id);
  const categoriesUrl = listUrl(
    connection,
    'categories',
    '[id,id_parent,active,name]',
    categoryIds,
  );

  const manufacturerRequest =
    product.id_manufacturer === 0
      ? Promise.resolve(null)
      : fetchJson(
          listUrl(
            connection,
            'manufacturers',
            '[id,active,name]',
            [product.id_manufacturer],
          ),
          connection,
          fetchImplementation,
        );
  const supplierRequest =
    product.id_supplier === 0
      ? Promise.resolve(null)
      : fetchJson(
          listUrl(
            connection,
            'suppliers',
            '[id,active,name]',
            [product.id_supplier],
          ),
          connection,
          fetchImplementation,
        );

  const [categoryData, manufacturerData, supplierData] = await Promise.all([
    fetchJson(categoriesUrl, connection, fetchImplementation),
    manufacturerRequest,
    supplierRequest,
  ]);
  const categories = categoryResponseSchema.safeParse(categoryData);
  const manufacturers =
    manufacturerData === null
      ? null
      : manufacturerResponseSchema.safeParse(manufacturerData);
  const suppliers =
    supplierData === null
      ? null
      : supplierResponseSchema.safeParse(supplierData);

  if (
    !categories.success ||
    (manufacturers !== null && !manufacturers.success) ||
    (suppliers !== null && !suppliers.success)
  ) {
    throw new Error('PrestaShop returnerede et ukendt katalogkontekstformat.');
  }

  const manufacturer = manufacturers?.data.manufacturers[0];
  const supplier = suppliers?.data.suppliers[0];

  return {
    categories: categories.data.categories.map((category) => ({
      id: category.id,
      parentId: category.id_parent || null,
      name: category.name,
      active: category.active === '1',
      isDefault: category.id === product.id_category_default,
    })),
    manufacturer: manufacturer
      ? {
          id: manufacturer.id,
          name: manufacturer.name,
          active: manufacturer.active === '1',
        }
      : null,
    supplier: supplier
      ? {
          id: supplier.id,
          name: supplier.name,
          active: supplier.active === '1',
        }
      : null,
  };
}

import { z } from 'zod';
import type { PrestaShopConnection } from './client.js';
import { requestPrestaShop } from './request.js';

const decimalTextSchema = z.string().regex(/^-?\d+(?:\.\d+)?$/);

const combinationResponseSchema = z.object({
  combinations: z.array(
    z.object({
      id: z.number().int().positive(),
      id_product: z.number().int().positive(),
      reference: z.string(),
      ean13: z.string(),
      price: decimalTextSchema,
      weight: decimalTextSchema,
      associations: z.object({
        product_option_values: z.array(
          z.object({ id: z.number().int().positive() }),
        ),
        images: z
          .array(z.object({ id: z.number().int().positive() }))
          .optional()
          .default([]),
      }),
    }),
  ),
});

const stockResponseSchema = z.object({
  stock_availables: z.array(
    z.object({
      id_product_attribute: z.number().int().nonnegative(),
      quantity: z.number().int(),
    }),
  ),
});

const optionValueResponseSchema = z.object({
  product_option_values: z.array(
    z.object({
      id: z.number().int().positive(),
      id_attribute_group: z.number().int().positive(),
      name: z.string(),
    }),
  ),
});

const optionGroupResponseSchema = z.object({
  product_options: z.array(
    z.object({
      id: z.number().int().positive(),
      name: z.string(),
    }),
  ),
});

export interface PrestaShopVariantOption {
  groupId: number;
  groupName: string;
  valueId: number;
  valueName: string;
}

export interface PrestaShopVariantSummary {
  id: number;
  productId: number;
  reference: string | null;
  ean13: string | null;
  priceImpact: string;
  weightImpact: string;
  quantity: number | null;
  imageIds: number[];
  options: PrestaShopVariantOption[];
}

export type PrestaShopVariantOptionLookup = PrestaShopVariantOption;

async function fetchJson(
  url: URL,
  connection: PrestaShopConnection,
  fetchImplementation: typeof fetch,
): Promise<unknown> {
  const response = await requestPrestaShop(
    connection,
    url,
    { headers: { Accept: 'application/json' } },
    fetchImplementation,
  );

  return response.json();
}

function createListUrl(
  connection: PrestaShopConnection,
  resource: string,
  display: string,
): URL {
  const url = new URL(`/api/${resource}/`, connection.baseUrl);
  url.searchParams.set('display', display);
  url.searchParams.set('output_format', 'JSON');
  return url;
}

export async function listVariantOptionLookup(
  connection: PrestaShopConnection,
  fetchImplementation: typeof fetch = fetch,
): Promise<PrestaShopVariantOptionLookup[]> {
  const valuesUrl = createListUrl(
    connection,
    'product_option_values',
    '[id,id_attribute_group,name]',
  );
  valuesUrl.searchParams.set('language', String(connection.languageId));
  valuesUrl.searchParams.set('limit', '0,1000');
  const values = optionValueResponseSchema.safeParse(
    await fetchJson(valuesUrl, connection, fetchImplementation),
  );
  if (!values.success) {
    throw new Error('PrestaShop returnerede et ukendt egenskabsværdiformat.');
  }

  const groupIds = [
    ...new Set(
      values.data.product_option_values.map(
        ({ id_attribute_group }) => id_attribute_group,
      ),
    ),
  ];
  if (groupIds.length === 0) return [];
  const groupsUrl = createListUrl(connection, 'product_options', '[id,name]');
  groupsUrl.searchParams.set('filter[id]', idFilter(groupIds));
  groupsUrl.searchParams.set('language', String(connection.languageId));
  groupsUrl.searchParams.set('limit', '0,1000');
  const groups = optionGroupResponseSchema.safeParse(
    await fetchJson(groupsUrl, connection, fetchImplementation),
  );
  if (!groups.success) {
    throw new Error('PrestaShop returnerede et ukendt egenskabsgruppeformat.');
  }
  const groupById = new Map(
    groups.data.product_options.map((group) => [group.id, group.name]),
  );
  return values.data.product_option_values.map((value) => {
    const groupName = groupById.get(value.id_attribute_group);
    if (!groupName) {
      throw new Error(
        `PrestaShop mangler egenskabsgruppen ${value.id_attribute_group}.`,
      );
    }
    return {
      groupId: value.id_attribute_group,
      groupName,
      valueId: value.id,
      valueName: value.name,
    };
  });
}

function idFilter(ids: number[]): string {
  return `[${ids.join('|')}]`;
}

export async function listProductVariants(
  connection: PrestaShopConnection,
  productId: number,
  fetchImplementation: typeof fetch = fetch,
): Promise<PrestaShopVariantSummary[]> {
  if (!Number.isInteger(productId) || productId < 1) {
    throw new Error('Produkt-id skal være et positivt heltal.');
  }

  const combinationsUrl = createListUrl(connection, 'combinations', 'full');
  combinationsUrl.searchParams.set('filter[id_product]', `[${productId}]`);

  const stockUrl = createListUrl(
    connection,
    'stock_availables',
    '[id_product_attribute,quantity]',
  );
  stockUrl.searchParams.set('filter[id_product]', `[${productId}]`);

  const [combinationResult, stockResult] = await Promise.all([
    fetchJson(combinationsUrl, connection, fetchImplementation),
    fetchJson(stockUrl, connection, fetchImplementation),
  ]);

  const normalizedCombinationResult =
    Array.isArray(combinationResult) && combinationResult.length === 0
      ? { combinations: [] }
      : combinationResult;
  const combinations = combinationResponseSchema.safeParse(
    normalizedCombinationResult,
  );
  const normalizedStockResult =
    Array.isArray(stockResult) && stockResult.length === 0
      ? { stock_availables: [] }
      : stockResult;
  const stocks = stockResponseSchema.safeParse(normalizedStockResult);

  if (!combinations.success || !stocks.success) {
    throw new Error(
      'PrestaShop returnerede et ukendt variant- eller lagerformat.',
    );
  }

  const valueIds = [
    ...new Set(
      combinations.data.combinations.flatMap((combination) =>
        combination.associations.product_option_values.map((value) => value.id),
      ),
    ),
  ];

  if (valueIds.length === 0) {
    return [];
  }

  const valuesUrl = createListUrl(
    connection,
    'product_option_values',
    '[id,id_attribute_group,name]',
  );
  valuesUrl.searchParams.set('filter[id]', idFilter(valueIds));
  valuesUrl.searchParams.set('language', String(connection.languageId));

  const values = optionValueResponseSchema.safeParse(
    await fetchJson(valuesUrl, connection, fetchImplementation),
  );

  if (!values.success) {
    throw new Error('PrestaShop returnerede et ukendt egenskabsværdiformat.');
  }

  const groupIds = [
    ...new Set(
      values.data.product_option_values.map(
        (value) => value.id_attribute_group,
      ),
    ),
  ];
  const groupsUrl = createListUrl(connection, 'product_options', '[id,name]');
  groupsUrl.searchParams.set('filter[id]', idFilter(groupIds));
  groupsUrl.searchParams.set('language', String(connection.languageId));

  const groups = optionGroupResponseSchema.safeParse(
    await fetchJson(groupsUrl, connection, fetchImplementation),
  );

  if (!groups.success) {
    throw new Error('PrestaShop returnerede et ukendt egenskabsgruppeformat.');
  }

  const stockByCombination = new Map(
    stocks.data.stock_availables.map((stock) => [
      stock.id_product_attribute,
      stock.quantity,
    ]),
  );
  const valueById = new Map(
    values.data.product_option_values.map((value) => [value.id, value]),
  );
  const groupById = new Map(
    groups.data.product_options.map((group) => [group.id, group]),
  );

  return combinations.data.combinations.map((combination) => ({
    id: combination.id,
    productId: combination.id_product,
    reference: combination.reference || null,
    ean13: combination.ean13 || null,
    priceImpact: combination.price,
    weightImpact: combination.weight,
    quantity: stockByCombination.get(combination.id) ?? null,
    imageIds: combination.associations.images.map((image) => image.id),
    options: combination.associations.product_option_values.map(({ id }) => {
      const value = valueById.get(id);
      const group = value ? groupById.get(value.id_attribute_group) : undefined;

      if (!value || !group) {
        throw new Error(
          `PrestaShop mangler egenskabsdata for kombination ${combination.id}.`,
        );
      }

      return {
        groupId: group.id,
        groupName: group.name,
        valueId: value.id,
        valueName: value.name,
      };
    }),
  }));
}

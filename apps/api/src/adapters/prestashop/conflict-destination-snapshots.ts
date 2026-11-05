import { z } from 'zod';
import type { ConflictDestinationSnapshot } from '../../conflicts/conflict-preview.js';
import type { PrestaShopCredentials } from './client.js';
import { requestPrestaShop } from './request.js';

const MAX_DESTINATIONS = 200;
const decimalPattern = /^-?\d+(?:\.\d+)?$/;

const resourceSchema = z.object({
  id: z.number().int().positive(),
  ean13: z.string(),
  wholesale_price: z.string().regex(/^\d+(?:\.\d+)?$/),
  weight: z.string().regex(decimalPattern),
});

const productResponseSchema = z.object({
  products: z.array(resourceSchema),
});

const combinationResponseSchema = z.object({
  combinations: z.array(
    resourceSchema.extend({ id_product: z.number().int().positive() }),
  ),
});

export type PrestaShopWeightUnit = 'kg' | 'g';

export type ConflictSnapshotDestination = {
  productId: number;
  variantId: number | null;
};

function destinationKey(destination: ConflictSnapshotDestination): string {
  return `${destination.productId}:${destination.variantId ?? 'product'}`;
}

function validateDestinations(
  destinations: ConflictSnapshotDestination[],
): void {
  if (destinations.length > MAX_DESTINATIONS) {
    throw new Error(
      `Der kan højst genlæses ${MAX_DESTINATIONS} PrestaShop-destinationer ad gangen.`,
    );
  }

  const keys = new Set<string>();
  for (const destination of destinations) {
    if (!Number.isInteger(destination.productId) || destination.productId < 1) {
      throw new Error('PrestaShop-produkt-id skal være et positivt heltal.');
    }
    if (
      destination.variantId !== null &&
      (!Number.isInteger(destination.variantId) || destination.variantId < 1)
    ) {
      throw new Error('PrestaShop-variant-id skal være et positivt heltal.');
    }
    const key = destinationKey(destination);
    if (keys.has(key)) {
      throw new Error(
        `PrestaShop-destinationen ${key} forekommer flere gange.`,
      );
    }
    keys.add(key);
  }
}

function buildListUrl(
  connection: PrestaShopCredentials,
  resource: 'products' | 'combinations',
  ids: number[],
): URL {
  const url = new URL(`/api/${resource}/`, connection.baseUrl);
  const fields =
    resource === 'products'
      ? '[id,ean13,wholesale_price,weight]'
      : '[id,id_product,ean13,wholesale_price,weight]';
  url.searchParams.set('output_format', 'JSON');
  url.searchParams.set('display', fields);
  url.searchParams.set('filter[id]', `[${ids.join('|')}]`);
  return url;
}

async function readJson(response: Response): Promise<unknown> {
  const value: unknown = await response.json();
  return Array.isArray(value) && value.length === 0 ? {} : value;
}

function toGrams(value: number, unit: PrestaShopWeightUnit): number {
  const grams = unit === 'kg' ? value * 1_000 : value;
  if (!Number.isFinite(grams) || grams < 0) {
    throw new Error(
      'PrestaShop-vægten kunne ikke omsættes til en gyldig gramværdi.',
    );
  }
  return Math.round(grams * 1_000_000) / 1_000_000;
}

function optionalEan(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

export async function readConflictDestinationSnapshots(
  connection: PrestaShopCredentials,
  destinations: ConflictSnapshotDestination[],
  weightUnit: PrestaShopWeightUnit,
  fetchImplementation: typeof fetch = fetch,
): Promise<ConflictDestinationSnapshot[]> {
  validateDestinations(destinations);
  if (destinations.length === 0) return [];

  const productIds = [
    ...new Set(destinations.map(({ productId }) => productId)),
  ];
  const variantIds = [
    ...new Set(
      destinations.flatMap(({ variantId }) =>
        variantId === null ? [] : [variantId],
      ),
    ),
  ];

  const productResponse = await requestPrestaShop(
    connection,
    buildListUrl(connection, 'products', productIds),
    {},
    fetchImplementation,
  );
  const rawProducts = await readJson(productResponse);
  const productResult = productResponseSchema.safeParse(rawProducts);
  if (!productResult.success) {
    throw new Error('PrestaShop returnerede et ukendt produktsnapshot-format.');
  }

  let combinations: z.infer<typeof combinationResponseSchema>['combinations'] =
    [];
  if (variantIds.length > 0) {
    const combinationResponse = await requestPrestaShop(
      connection,
      buildListUrl(connection, 'combinations', variantIds),
      {},
      fetchImplementation,
    );
    const rawCombinations = await readJson(combinationResponse);
    const combinationResult =
      combinationResponseSchema.safeParse(rawCombinations);
    if (!combinationResult.success) {
      throw new Error(
        'PrestaShop returnerede et ukendt variantsnapshot-format.',
      );
    }
    combinations = combinationResult.data.combinations;
  }

  const products = new Map(
    productResult.data.products.map((product) => [product.id, product]),
  );
  const variants = new Map(
    combinations.map((variant) => [variant.id, variant]),
  );

  return destinations.map((destination): ConflictDestinationSnapshot => {
    const product = products.get(destination.productId);
    if (!product) {
      throw new Error(
        `PrestaShop-produkt ${destination.productId} kunne ikke genlæses.`,
      );
    }

    if (destination.variantId === null) {
      return {
        destination,
        ean: optionalEan(product.ean13),
        purchasePrice: product.wholesale_price,
        weightGrams: toGrams(Number(product.weight), weightUnit),
      };
    }

    const variant = variants.get(destination.variantId);
    if (!variant) {
      throw new Error(
        `PrestaShop-variant ${destination.variantId} kunne ikke genlæses.`,
      );
    }
    if (variant.id_product !== destination.productId) {
      throw new Error(
        `PrestaShop-variant ${variant.id} tilhører ikke produkt ${destination.productId}.`,
      );
    }

    const combinedWeight = Number(product.weight) + Number(variant.weight);
    return {
      destination,
      ean: optionalEan(variant.ean13),
      purchasePrice: variant.wholesale_price,
      weightGrams: toGrams(combinedWeight, weightUnit),
    };
  });
}

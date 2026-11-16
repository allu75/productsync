import { listProductsPage } from '../adapters/prestashop/client.js';
import { loadPrestaShopCreationSpikeEnvironment } from '../adapters/prestashop/config.js';
import { readProductDefaultsByReference } from '../adapters/prestashop/product-defaults.js';
import { requestPrestaShop } from '../adapters/prestashop/request.js';
import {
  listProductVariants,
  listVariantOptionLookup,
} from '../adapters/prestashop/variants.js';
import { requireVerifiedPrestaShopWriteVersion } from '../adapters/prestashop/version.js';

function readArgument(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
}

const reference = readArgument('--reference');
if (!reference) {
  throw new Error('Angiv produktreferencen med --reference <reference>.');
}

const environment = loadPrestaShopCreationSpikeEnvironment();
const connection = {
  baseUrl: environment.PRESTASHOP_BASE_URL,
  apiKey: environment.PRESTASHOP_WRITE_API_KEY,
  languageId: environment.PRESTASHOP_LANGUAGE_ID,
};

await requireVerifiedPrestaShopWriteVersion(connection);
const options = await listVariantOptionLookup(connection);
const page = await listProductsPage(connection, { reference, limit: 2 });

console.log(`Produktreference: ${reference}`);
console.log(`Variantegenskabsværdier kan læses: ${options.length}`);
console.log(`Produkter med referencen: ${page.items.length}`);

if (page.items.length === 1) {
  const product = await readProductDefaultsByReference(connection, reference);
  const combinationsUrl = new URL('/api/combinations/', connection.baseUrl);
  combinationsUrl.searchParams.set('display', 'full');
  combinationsUrl.searchParams.set('output_format', 'JSON');
  combinationsUrl.searchParams.set('filter[id_product]', `[${product.id}]`);
  const stocksUrl = new URL('/api/stock_availables/', connection.baseUrl);
  stocksUrl.searchParams.set('display', '[id_product_attribute,quantity]');
  stocksUrl.searchParams.set('output_format', 'JSON');
  stocksUrl.searchParams.set('filter[id_product]', `[${product.id}]`);
  const [combinationResponse, stockResponse] = await Promise.all([
    requestPrestaShop(connection, combinationsUrl, {
      headers: { Accept: 'application/json' },
    }),
    requestPrestaShop(connection, stocksUrl, {
      headers: { Accept: 'application/json' },
    }),
  ]);
  const [combinationBody, stockBody] = await Promise.all([
    combinationResponse.json(),
    stockResponse.json(),
  ]);
  console.log(`Produkt-id: ${product.id}`);
  console.log(`Aktivt: ${product.active}`);
  console.log(`Synlighed: ${product.visibility}`);
  console.log(`Kan bestilles: ${product.availableForOrder}`);
  console.log(`Vis pris: ${product.showPrice}`);
  console.log(`Råt kombinationsformat: ${JSON.stringify(combinationBody)}`);
  console.log(`Råt lagerformat: ${JSON.stringify(stockBody)}`);
  const variants = await listProductVariants(connection, product.id);
  console.log(`Kombinationer: ${variants.length}`);
}

console.log('Diagnosen var skrivefri og har ikke ændret PrestaShop eller kørslen.');

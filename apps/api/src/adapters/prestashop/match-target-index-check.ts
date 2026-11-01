import { loadPrestaShopEnvironment } from './config.js';
import { buildPrestaShopMatchTargetIndex } from './match-target-index.js';

const environment = loadPrestaShopEnvironment();
const index = await buildPrestaShopMatchTargetIndex({
  baseUrl: environment.PRESTASHOP_BASE_URL,
  apiKey: environment.PRESTASHOP_API_KEY,
  languageId: environment.PRESTASHOP_LANGUAGE_ID,
});

const standardProducts = index.destinations.filter(
  (destination) => destination.variantId === null,
).length;
const combinations = index.destinations.length - standardProducts;

console.log(
  `Matchindeks: ${index.productsScanned} produkter gav ${index.destinations.length} destinationer.`,
);
console.log(`- Standardprodukter: ${standardProducts}`);
console.log(`- Kombinationer: ${combinations}`);

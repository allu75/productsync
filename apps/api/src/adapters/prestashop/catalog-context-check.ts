import { getProductCatalogContext } from './catalog-context.js';
import { loadPrestaShopEnvironment } from './config.js';

const environment = loadPrestaShopEnvironment();
const context = await getProductCatalogContext(
  {
    baseUrl: environment.PRESTASHOP_BASE_URL,
    apiKey: environment.PRESTASHOP_API_KEY,
    languageId: environment.PRESTASHOP_LANGUAGE_ID,
  },
  1,
);

const categoryPath = context.categories.map(({ name }) => name).join(' > ');
console.log(`Kategorier: ${categoryPath}.`);
console.log(`Producent: ${context.manufacturer?.name ?? 'ingen'}.`);
console.log(`Leverandør: ${context.supplier?.name ?? 'ingen'}.`);

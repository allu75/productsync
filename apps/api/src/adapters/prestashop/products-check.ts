import { listProducts } from './client.js';
import { loadPrestaShopEnvironment } from './config.js';

const environment = loadPrestaShopEnvironment();
const products = await listProducts({
  baseUrl: environment.PRESTASHOP_BASE_URL,
  apiKey: environment.PRESTASHOP_API_KEY,
  languageId: environment.PRESTASHOP_LANGUAGE_ID,
});

const product = products[0];

if (!product) {
  console.log(
    'Forbindelsen virker, men PrestaShop returnerede ingen produkter.',
  );
} else {
  console.log(
    `Hentede produkt ${product.id}: ${product.name} (${product.reference ?? 'uden reference'}).`,
  );
}

import { verifyPrestaShopConnection } from './client.js';
import { loadPrestaShopEnvironment } from './config.js';

const environment = loadPrestaShopEnvironment();

await verifyPrestaShopConnection({
  baseUrl: environment.PRESTASHOP_BASE_URL,
  apiKey: environment.PRESTASHOP_API_KEY,
});

console.log(
  'Forbindelsen til PrestaShop Webservice virker med read-only-adgang til products.',
);

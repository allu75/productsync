import { loadPrestaShopEnvironment } from './config.js';
import { fetchProductImage } from './images.js';

const environment = loadPrestaShopEnvironment();
const image = await fetchProductImage(
  {
    baseUrl: environment.PRESTASHOP_BASE_URL,
    apiKey: environment.PRESTASHOP_API_KEY,
    languageId: environment.PRESTASHOP_LANGUAGE_ID,
  },
  1,
  1,
);

console.log(
  `Hentede billede 1 som ${image.contentType} (${image.bytes.byteLength} bytes).`,
);

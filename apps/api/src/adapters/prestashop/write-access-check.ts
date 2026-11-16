import { loadPrestaShopWriteEnvironment } from './config.js';
import { PrestaShopRequestError } from './request.js';
import { listVariantOptionLookup } from './variants.js';
import { detectPrestaShopVersion } from './version.js';

const environment = loadPrestaShopWriteEnvironment();

try {
  const connection = {
    baseUrl: environment.PRESTASHOP_BASE_URL,
    apiKey: environment.PRESTASHOP_WRITE_API_KEY,
    languageId: environment.PRESTASHOP_LANGUAGE_ID,
  };
  const version = await detectPrestaShopVersion(connection);
  const options = await listVariantOptionLookup(connection);
  console.log(
    `Skrive-API-nøglen fik læseadgang til PrestaShop ${version} og ${options.length} variantegenskabsværdier. Ingen skrivning blev udført.`,
  );
} catch (error) {
  if (error instanceof PrestaShopRequestError) {
    throw new Error(
      `Skrive-API-nøglen blev afvist med HTTP-status ${error.status ?? 'ukendt'}. Ingen skrivning blev udført.`,
      { cause: error },
    );
  }
  throw error;
}

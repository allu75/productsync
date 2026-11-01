import { loadPrestaShopEnvironment } from './config.js';
import { listProductVariants } from './variants.js';

const environment = loadPrestaShopEnvironment();
const variants = await listProductVariants(
  {
    baseUrl: environment.PRESTASHOP_BASE_URL,
    apiKey: environment.PRESTASHOP_API_KEY,
    languageId: environment.PRESTASHOP_LANGUAGE_ID,
  },
  1,
);

console.log(`Hentede ${variants.length} varianter for produkt 1.`);

for (const variant of variants) {
  const options = variant.options
    .map((option) => `${option.groupName}: ${option.valueName}`)
    .join(', ');
  console.log(
    `Variant ${variant.id}: ${options}; lager ${variant.quantity ?? 'ukendt'}; billeder ${variant.imageIds.join(', ') || 'ingen'}.`,
  );
}

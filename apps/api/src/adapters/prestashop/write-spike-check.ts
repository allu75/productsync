import { loadPrestaShopWriteEnvironment } from './config.js';
import { runReversibleDescriptionWriteSpike } from './write-spike.js';

const environment = loadPrestaShopWriteEnvironment();
const result = await runReversibleDescriptionWriteSpike(
  {
    baseUrl: environment.PRESTASHOP_BASE_URL,
    apiKey: environment.PRESTASHOP_WRITE_API_KEY,
    languageId: environment.PRESTASHOP_LANGUAGE_ID,
  },
  `ProductSync reversible write spike ${new Date().toISOString()}`,
);

console.log(
  `Produkt ${result.productId}: testændringen blev verificeret, og den oprindelige beskrivelse blev gendannet.`,
);

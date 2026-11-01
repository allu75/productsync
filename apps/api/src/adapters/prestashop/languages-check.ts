import { loadPrestaShopEnvironment } from './config.js';
import {
  findActiveTargetLanguage,
  listPrestaShopLanguages,
} from './languages.js';

const environment = loadPrestaShopEnvironment();
const languages = await listPrestaShopLanguages({
  baseUrl: environment.PRESTASHOP_BASE_URL,
  apiKey: environment.PRESTASHOP_API_KEY,
});
const targetLanguage = findActiveTargetLanguage(
  languages,
  environment.PRESTASHOP_LANGUAGE_ID,
);

console.log(
  `Valgt målsprog: ${targetLanguage.name} (${targetLanguage.isoCode}, id ${targetLanguage.id}).`,
);

import { loadPrestaShopEnvironment } from './config.js';
import { inspectProductSchemas } from './product-schema.js';
import { detectPrestaShopVersion } from './version.js';

const environment = loadPrestaShopEnvironment();
const credentials = {
  baseUrl: environment.PRESTASHOP_BASE_URL,
  apiKey: environment.PRESTASHOP_API_KEY,
};
const [version, analysis] = await Promise.all([
  detectPrestaShopVersion(credentials),
  inspectProductSchemas(credentials),
]);
const requiredFields = analysis.synopsisFields
  .filter(({ required }) => required)
  .map(({ name }) => name);
const readOnlyFields = analysis.synopsisFields
  .filter(({ readOnly }) => readOnly)
  .map(({ name }) => name);

console.log(`PrestaShop ${version} produktskema:`);
console.log(`- Felter i blank-skema: ${analysis.blankFieldNames.length}`);
console.log(
  `- Påkrævede topniveau-felter: ${requiredFields.join(', ') || 'ingen'}`,
);
console.log(
  `- Read-only topniveau-felter: ${readOnlyFields.join(', ') || 'ingen'}`,
);

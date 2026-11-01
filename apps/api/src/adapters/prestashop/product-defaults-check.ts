import { loadPrestaShopEnvironment } from './config.js';
import { readWriteSpikeProductDefaults } from './product-defaults.js';

const environment = loadPrestaShopEnvironment();
const product = await readWriteSpikeProductDefaults({
  baseUrl: environment.PRESTASHOP_BASE_URL,
  apiKey: environment.PRESTASHOP_API_KEY,
  languageId: environment.PRESTASHOP_LANGUAGE_ID,
});

console.log(`Manuelt oprettet testprodukt ${product.id}:`);
console.log(`- reference: ${product.reference}`);
console.log(`- navn: ${product.name}`);
console.log(`- URL-navn: ${product.linkRewrite}`);
console.log(`- aktivt: ${product.active}`);
console.log(`- pris: ${product.price}`);
console.log(`- standardkategori-id: ${product.defaultCategoryId}`);
console.log(`- standardbutik-id: ${product.defaultShopId}`);
console.log(`- afgiftsregelgruppe-id: ${product.taxRulesGroupId}`);
console.log(`- produkttype: ${product.productType}`);
console.log(`- tilstand: ${product.state}`);
console.log(`- synlighed: ${product.visibility}`);
console.log(`- kan bestilles: ${product.availableForOrder}`);
console.log(`- vis pris: ${product.showPrice}`);

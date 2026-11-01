import { loadPrestaShopCreationSpikeEnvironment } from './config.js';
import { runProductCreateSpike } from './product-create-spike.js';

const environment = loadPrestaShopCreationSpikeEnvironment();
const result = await runProductCreateSpike(
  {
    baseUrl: environment.PRESTASHOP_BASE_URL,
    apiKey: environment.PRESTASHOP_WRITE_API_KEY,
    languageId: environment.PRESTASHOP_LANGUAGE_ID,
  },
  {
    shopId: environment.PRESTASHOP_TEST_SHOP_ID,
    categoryId: environment.PRESTASHOP_TEST_CATEGORY_ID,
    taxRulesGroupId: environment.PRESTASHOP_TEST_TAX_RULES_GROUP_ID,
  },
);

console.log(
  `Produkt ${result.productId} (${result.reference}) blev oprettet og verificeret som restriktiv kladde.`,
);

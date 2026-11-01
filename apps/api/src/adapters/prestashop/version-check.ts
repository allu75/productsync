import { loadPrestaShopEnvironment } from './config.js';
import { assessPrestaShopVersion, detectPrestaShopVersion } from './version.js';

const environment = loadPrestaShopEnvironment();
const compatibility = assessPrestaShopVersion(
  await detectPrestaShopVersion({
    baseUrl: environment.PRESTASHOP_BASE_URL,
    apiKey: environment.PRESTASHOP_API_KEY,
  }),
);

console.log(
  `PrestaShop ${compatibility.observedVersion}: læsning=${compatibility.readStatus}, skrivning=${compatibility.writeStatus}.`,
);

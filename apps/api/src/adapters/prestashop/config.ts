import { z } from 'zod';

const prestaShopEnvironmentSchema = z.object({
  PRESTASHOP_BASE_URL: z.string().url(),
  PRESTASHOP_API_KEY: z.string().length(32),
});

export type PrestaShopEnvironment = z.infer<
  typeof prestaShopEnvironmentSchema
>;

export function loadPrestaShopEnvironment(
  source: NodeJS.ProcessEnv = process.env,
): PrestaShopEnvironment {
  return prestaShopEnvironmentSchema.parse(source);
}

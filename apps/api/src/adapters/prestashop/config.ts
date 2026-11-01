import { z } from 'zod';

const prestaShopEnvironmentSchema = z.object({
  PRESTASHOP_BASE_URL: z.string().url(),
  PRESTASHOP_API_KEY: z.string().length(32),
  PRESTASHOP_LANGUAGE_ID: z.coerce.number().int().positive(),
});

const prestaShopWriteEnvironmentSchema = prestaShopEnvironmentSchema.extend({
  PRESTASHOP_WRITE_API_KEY: z.string().length(32),
});

export type PrestaShopEnvironment = z.infer<typeof prestaShopEnvironmentSchema>;
export type PrestaShopWriteEnvironment = z.infer<
  typeof prestaShopWriteEnvironmentSchema
>;

export function loadPrestaShopEnvironment(
  source: NodeJS.ProcessEnv = process.env,
): PrestaShopEnvironment {
  return prestaShopEnvironmentSchema.parse(source);
}

export function loadPrestaShopWriteEnvironment(
  source: NodeJS.ProcessEnv = process.env,
): PrestaShopWriteEnvironment {
  return prestaShopWriteEnvironmentSchema.parse(source);
}

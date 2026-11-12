import { z } from 'zod';

const prestaShopEnvironmentSchema = z.object({
  PRESTASHOP_BASE_URL: z.string().url(),
  PRESTASHOP_API_KEY: z.string().length(32),
  PRESTASHOP_LANGUAGE_ID: z.coerce.number().int().positive(),
  PRESTASHOP_WEIGHT_UNIT: z.enum(['kg', 'g']),
});

const prestaShopWriteEnvironmentSchema = prestaShopEnvironmentSchema.extend({
  PRESTASHOP_WRITE_API_KEY: z.string().length(32),
});

const prestaShopCreationSpikeEnvironmentSchema =
  prestaShopWriteEnvironmentSchema.extend({
    PRESTASHOP_TEST_SHOP_ID: z.coerce.number().int().positive(),
    PRESTASHOP_TEST_CATEGORY_ID: z.coerce.number().int().positive(),
    PRESTASHOP_TEST_TAX_RULES_GROUP_ID: z.coerce.number().int().nonnegative(),
    PRESTASHOP_PRODUCT_CREATE_ENABLED: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
  });

export type PrestaShopEnvironment = z.infer<typeof prestaShopEnvironmentSchema>;
export type PrestaShopWriteEnvironment = z.infer<
  typeof prestaShopWriteEnvironmentSchema
>;
export type PrestaShopCreationSpikeEnvironment = z.infer<
  typeof prestaShopCreationSpikeEnvironmentSchema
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

export function loadPrestaShopCreationSpikeEnvironment(
  source: NodeJS.ProcessEnv = process.env,
): PrestaShopCreationSpikeEnvironment {
  return prestaShopCreationSpikeEnvironmentSchema.parse(source);
}

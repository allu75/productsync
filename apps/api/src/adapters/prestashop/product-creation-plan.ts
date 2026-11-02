import { z } from 'zod';

export const productCreationPlanSchema = z.object({
  languageId: z.number().int().positive(),
  shopId: z.number().int().positive(),
  categoryId: z.number().int().positive(),
  taxRulesGroupId: z.number().int().nonnegative(),
  productType: z.enum(['standard', 'combinations']),
  reference: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[^<>;={}]*$/u),
  name: z.string().trim().min(1).max(128),
  linkRewrite: z
    .string()
    .trim()
    .min(1)
    .max(128)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
});

export type ProductCreationPlan = z.infer<typeof productCreationPlanSchema>;

function escapeCdata(value: string): string {
  return value.replaceAll(']]>', ']]]]><![CDATA[>');
}

export function buildDraftProductCreationXml(
  plan: ProductCreationPlan,
): string {
  const parsed = productCreationPlanSchema.safeParse(plan);

  if (!parsed.success) {
    throw new Error('Oprettelsesplanen indeholdt ugyldige produktfelter.');
  }

  const {
    languageId,
    shopId,
    categoryId,
    taxRulesGroupId,
    productType,
    reference,
    name,
    linkRewrite,
  } = parsed.data;

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<prestashop xmlns:xlink="http://www.w3.org/1999/xlink">',
    '<product>',
    `<id_category_default><![CDATA[${categoryId}]]></id_category_default>`,
    `<id_tax_rules_group><![CDATA[${taxRulesGroupId}]]></id_tax_rules_group>`,
    `<id_shop_default><![CDATA[${shopId}]]></id_shop_default>`,
    `<reference><![CDATA[${escapeCdata(reference)}]]></reference>`,
    '<state><![CDATA[1]]></state>',
    `<product_type><![CDATA[${productType}]]></product_type>`,
    '<price><![CDATA[0]]></price>',
    '<active><![CDATA[0]]></active>',
    '<visibility><![CDATA[none]]></visibility>',
    '<available_for_order><![CDATA[0]]></available_for_order>',
    '<show_price><![CDATA[0]]></show_price>',
    `<name><language id="${languageId}"><![CDATA[${escapeCdata(name)}]]></language></name>`,
    `<link_rewrite><language id="${languageId}"><![CDATA[${escapeCdata(linkRewrite)}]]></language></link_rewrite>`,
    '<associations><categories><category>',
    `<id><![CDATA[${categoryId}]]></id>`,
    '</category></categories></associations>',
    '</product>',
    '</prestashop>',
  ].join('');
}

import { describe, expect, it } from 'vitest';
import { buildDraftProductCreationXml } from './product-creation-plan.js';

const plan = {
  languageId: 1,
  shopId: 1,
  categoryId: 2,
  taxRulesGroupId: 0,
  productType: 'standard' as const,
  reference: 'PRODUCTSYNC-CREATE-TEST',
  name: 'ProductSync Create Test',
  linkRewrite: 'productsync-create-test',
};

describe('draft product creation plan', () => {
  it('builds a restricted inactive product payload', () => {
    const xml = buildDraftProductCreationXml(plan);

    expect(xml).toContain('<price><![CDATA[0]]></price>');
    expect(xml).toContain('<active><![CDATA[0]]></active>');
    expect(xml).toContain('<visibility><![CDATA[none]]></visibility>');
    expect(xml).toContain(
      '<available_for_order><![CDATA[0]]></available_for_order>',
    );
    expect(xml).toContain('<show_price><![CDATA[0]]></show_price>');
    expect(xml).toContain(
      '<id_category_default><![CDATA[2]]></id_category_default>',
    );
    expect(xml).toContain(
      '<associations><categories><category><id><![CDATA[2]]></id>',
    );
  });

  it('contains only approved creation fields', () => {
    const xml = buildDraftProductCreationXml(plan);

    expect(xml).not.toContain('<ean13>');
    expect(xml).not.toContain('<image>');
    expect(xml).not.toContain('<id_supplier>');
    expect(xml).not.toContain('<supplier_reference>');
  });

  it('rejects invalid references, slugs and local identifiers', () => {
    expect(() =>
      buildDraftProductCreationXml({ ...plan, reference: 'INVALID<REF' }),
    ).toThrow('ugyldige produktfelter');
    expect(() =>
      buildDraftProductCreationXml({ ...plan, linkRewrite: 'Invalid slug' }),
    ).toThrow('ugyldige produktfelter');
    expect(() =>
      buildDraftProductCreationXml({ ...plan, categoryId: 0 }),
    ).toThrow('ugyldige produktfelter');
  });

  it('uses the approved product type and selected language', () => {
    const xml = buildDraftProductCreationXml({
      ...plan,
      productType: 'combinations',
      languageId: 3,
    });

    expect(xml).toContain(
      '<product_type><![CDATA[combinations]]></product_type>',
    );
    expect(xml).toContain('<name><language id="3">');
  });
});

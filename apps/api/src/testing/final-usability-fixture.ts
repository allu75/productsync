import { normalizeEan, normalizeSku } from '../matching/identifiers.js';
import type { MatchTargetVariant } from '../matching/variant-matcher.js';

function targetKey(target: MatchTargetVariant): string {
  return `${target.productId}:${target.variantId ?? 0}`;
}

export function buildFinalUsabilityCsv(targets: MatchTargetVariant[]): {
  content: string;
  eanTarget: MatchTargetVariant;
  skuTarget: MatchTargetVariant;
} {
  const eanTargets = targets.filter(
    (target) => normalizeEan(target.ean).usable,
  );
  const skuTargets = targets.filter(
    (target) => normalizeSku(target.sku) !== null,
  );
  const eanTarget = eanTargets[0];
  const skuTarget = skuTargets.find(
    (target) => !eanTarget || targetKey(target) !== targetKey(eanTarget),
  );
  if (!eanTarget || !skuTarget) {
    throw new Error(
      `Testkataloget kan ikke danne et tvetydigt match: ${eanTargets.length} destinationer har gyldig EAN, og ${skuTargets.length} har SKU. Der kræves en gyldig EAN-destination og en anden destination med SKU.`,
    );
  }
  const ean = normalizeEan(eanTarget.ean).value!;
  const sku = normalizeSku(skuTarget.sku)!;
  const unmatchedSku = `PRODUCTSYNC-USABILITY-NO-MATCH-${Date.now()}`;
  const rows = [
    'parent_code;item_code;barcode;title;colour;size;cost_dkk;stock_status;weight_grams',
    `USABILITY-AMBIGUOUS;${sku};${ean};"Beskyttelsesudstyr, blå";Blue;M;199,95;available;500`,
    `USABILITY-NEW;${unmatchedSku};;"Beskyttelsesudstyr, rød";Red;L;249,95;limited;650`,
  ];
  return { content: `${rows.join('\n')}\n`, eanTarget, skuTarget };
}

import { z } from 'zod';

const nullableTextSchema = z.string().trim().min(1).nullable();
const nullableMeasurementSchema = z.number().finite().nonnegative().nullable();

export const normalizedNamedValueSchema = z.object({
  name: z.string().trim().min(1),
  value: z.string().trim().min(1),
  unit: nullableTextSchema,
});

export const normalizedMoneySchema = z.object({
  decimalAmount: z
    .string()
    .regex(
      /^(?:0|[1-9]\d*)(?:\.\d+)?$/,
      'Beløbet skal være positiv decimaltekst.',
    ),
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/, 'Valuta skal være en ISO-kode med tre bogstaver.'),
  taxBasis: z.enum(['unknown', 'exclusive', 'inclusive']),
});

export const normalizedDimensionsSchema = z.object({
  depthMillimeters: nullableMeasurementSchema,
  widthMillimeters: nullableMeasurementSchema,
  heightMillimeters: nullableMeasurementSchema,
  weightGrams: nullableMeasurementSchema,
  volumeCubicCentimeters: nullableMeasurementSchema,
});

export const normalizedSupplierStockSchema = z.object({
  status: z.enum(['unavailable', 'limited', 'available', 'unknown']),
  reportedQuantity: z.number().int().nonnegative().nullable(),
  isMinimumQuantity: z.boolean().nullable(),
  observedAt: z.iso.datetime({ offset: true }).nullable(),
});

export const normalizedImageSchema = z.object({
  sourceIdentity: z.string().trim().min(1),
  position: z.number().int().nonnegative(),
  altText: nullableTextSchema,
});

export const normalizedVariantSchema = z.object({
  sourceRecordIndex: z.number().int().nonnegative(),
  supplierSku: nullableTextSchema,
  ean: nullableTextSchema,
  name: nullableTextSchema,
  attributes: z.array(normalizedNamedValueSchema),
  description: nullableTextSchema,
  dimensions: normalizedDimensionsSchema,
  purchasePrice: normalizedMoneySchema.nullable(),
  suggestedRetailPrice: normalizedMoneySchema.nullable(),
  suggestedOfferPrice: normalizedMoneySchema.nullable(),
  supplierStock: normalizedSupplierStockSchema.nullable(),
  images: z.array(normalizedImageSchema),
});

export const normalizedFieldProvenanceSchema = z.object({
  fieldPath: z.string().trim().min(1),
  sourceRecordIndex: z.number().int().nonnegative(),
  sourceField: z.string().trim().min(1),
  rawValue: z.string().nullable(),
  transformation: nullableTextSchema,
});

export const normalizedProductGroupSchema = z.object({
  supplierProfileId: z.string().trim().min(1),
  importRunId: z.string().trim().min(1),
  externalGroupReference: nullableTextSchema,
  mainReference: nullableTextSchema,
  name: nullableTextSchema,
  brand: nullableTextSchema,
  description: nullableTextSchema,
  specifications: z.array(normalizedNamedValueSchema),
  images: z.array(normalizedImageSchema),
  variants: z.array(normalizedVariantSchema).min(1),
  provenance: z.array(normalizedFieldProvenanceSchema),
});

export const normalizedProductPurposeSchema = z.enum([
  'matching',
  'update',
  'creation',
]);

export const normalizedProductValidationIssueSchema = z.object({
  code: z.enum([
    'GROUP_NAME_REQUIRED',
    'MAIN_REFERENCE_REQUIRED',
    'VARIANT_SKU_REQUIRED',
    'VARIANT_SKU_DUPLICATE',
  ]),
  fieldPath: z.string().trim().min(1),
  message: z.string().trim().min(1),
});

export const normalizedProductValidationResultSchema = z.object({
  valid: z.boolean(),
  issues: z.array(normalizedProductValidationIssueSchema),
});

export type NormalizedNamedValue = z.infer<typeof normalizedNamedValueSchema>;
export type NormalizedMoney = z.infer<typeof normalizedMoneySchema>;
export type NormalizedDimensions = z.infer<typeof normalizedDimensionsSchema>;
export type NormalizedSupplierStock = z.infer<
  typeof normalizedSupplierStockSchema
>;
export type NormalizedImage = z.infer<typeof normalizedImageSchema>;
export type NormalizedVariant = z.infer<typeof normalizedVariantSchema>;
export type NormalizedFieldProvenance = z.infer<
  typeof normalizedFieldProvenanceSchema
>;
export type NormalizedProductGroup = z.infer<
  typeof normalizedProductGroupSchema
>;
export type NormalizedProductPurpose = z.infer<
  typeof normalizedProductPurposeSchema
>;
export type NormalizedProductValidationIssue = z.infer<
  typeof normalizedProductValidationIssueSchema
>;
export type NormalizedProductValidationResult = z.infer<
  typeof normalizedProductValidationResultSchema
>;

export function validateNormalizedProductForPurpose(
  group: NormalizedProductGroup,
  purpose: NormalizedProductPurpose,
): NormalizedProductValidationResult {
  const issues: NormalizedProductValidationIssue[] = [];

  if (purpose === 'creation') {
    if (group.name === null) {
      issues.push({
        code: 'GROUP_NAME_REQUIRED',
        fieldPath: 'name',
        message: 'Et nyt produkt skal have et produktnavn.',
      });
    }

    if (group.mainReference === null) {
      issues.push({
        code: 'MAIN_REFERENCE_REQUIRED',
        fieldPath: 'mainReference',
        message: 'Et nyt produkt skal have en unik hovedreference.',
      });
    }

    const seenSkus = new Set<string>();
    group.variants.forEach((variant, index) => {
      if (variant.supplierSku === null) {
        issues.push({
          code: 'VARIANT_SKU_REQUIRED',
          fieldPath: `variants.${index}.supplierSku`,
          message: 'Hver variant i et nyt produkt skal have en SKU.',
        });
        return;
      }

      if (seenSkus.has(variant.supplierSku)) {
        issues.push({
          code: 'VARIANT_SKU_DUPLICATE',
          fieldPath: `variants.${index}.supplierSku`,
          message: `Variant-SKU'en "${variant.supplierSku}" forekommer flere gange i produktgruppen.`,
        });
      }
      seenSkus.add(variant.supplierSku);
    });
  }

  return normalizedProductValidationResultSchema.parse({
    valid: issues.length === 0,
    issues,
  });
}

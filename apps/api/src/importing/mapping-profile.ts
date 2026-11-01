import { z } from 'zod';

import { sourceFormatSchema } from './source-document.js';

const nullableTextSchema = z.string().trim().min(1).nullable();

export const csvMappingSourceSchema = z.object({
  format: z.literal('csv'),
  delimiter: z.enum(['comma', 'semicolon']),
});

export const xmlMappingSourceSchema = z.object({
  format: z.literal('xml'),
  recordPath: z.string().trim().min(1),
});

export const mappingSourceSchema = z.discriminatedUnion('format', [
  csvMappingSourceSchema,
  xmlMappingSourceSchema,
]);

export const simpleMappingTargetSchema = z.object({
  kind: z.literal('field'),
  field: z.enum([
    'group.externalGroupReference',
    'group.name',
    'variant.supplierSku',
    'variant.ean',
    'variant.name',
    'variant.dimensions.depthMillimeters',
    'variant.dimensions.widthMillimeters',
    'variant.dimensions.heightMillimeters',
    'variant.dimensions.weightGrams',
    'variant.supplierStock.status',
    'variant.supplierStock.reportedQuantity',
  ]),
});

export const moneyMappingTargetSchema = z.object({
  kind: z.literal('money'),
  field: z.literal('variant.purchasePrice'),
  currency: z.string().regex(/^[A-Z]{3}$/),
  taxBasis: z.enum(['unknown', 'exclusive', 'inclusive']),
});

export const namedValueMappingTargetSchema = z.object({
  kind: z.literal('named-value'),
  field: z.enum(['variant.attribute', 'group.specification']),
  name: z.string().trim().min(1),
  unit: nullableTextSchema,
});

export const mappingTargetSchema = z.discriminatedUnion('kind', [
  simpleMappingTargetSchema,
  moneyMappingTargetSchema,
  namedValueMappingTargetSchema,
]);

const stockStatusValueSchema = z.object({
  sourceValue: z.string().trim().min(1),
  targetStatus: z.enum(['unavailable', 'limited', 'available', 'unknown']),
});

export const mappingTransformationSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('trim') }),
  z.object({ kind: z.literal('empty-to-null') }),
  z.object({
    kind: z.literal('parse-decimal'),
    decimalSeparator: z.enum(['comma', 'dot']),
  }),
  z.object({ kind: z.literal('parse-integer') }),
  z.object({
    kind: z.literal('length-to-millimeters'),
    sourceUnit: z.enum(['millimeter', 'centimeter']),
  }),
  z.object({
    kind: z.literal('weight-to-grams'),
    sourceUnit: z.enum(['gram', 'kilogram']),
  }),
  z
    .object({
      kind: z.literal('map-stock-status'),
      caseSensitive: z.boolean(),
      values: z.array(stockStatusValueSchema).min(1),
    })
    .superRefine((transformation, context) => {
      const comparableValues = transformation.values.map((entry) =>
        transformation.caseSensitive
          ? entry.sourceValue
          : entry.sourceValue.toLocaleLowerCase('en-US'),
      );

      if (new Set(comparableValues).size !== comparableValues.length) {
        context.addIssue({
          code: 'custom',
          path: ['values'],
          message: 'Lagertransformationens kildeværdier skal være unikke.',
        });
      }
    }),
]);

export const fieldMappingSchema = z.object({
  sourceField: z.string().trim().min(1),
  target: mappingTargetSchema,
  transformations: z.array(mappingTransformationSchema),
});

export const supplierMappingProfileSchema = z.object({
  profileId: z.string().trim().min(1),
  name: z.string().trim().min(1),
  source: mappingSourceSchema,
  groupingSourceField: nullableTextSchema,
  mappings: z.array(fieldMappingSchema).min(1),
});

export const mappingProfileIssueSchema = z.object({
  code: z.enum([
    'SOURCE_FORMAT_MISMATCH',
    'GROUPING_SOURCE_FIELD_UNKNOWN',
    'GROUPING_MAPPING_REQUIRED',
    'MAPPING_SOURCE_FIELD_UNKNOWN',
    'MAPPING_TARGET_DUPLICATE',
  ]),
  path: z.string().trim().min(1),
  message: z.string().trim().min(1),
});

export const mappingProfileValidationResultSchema = z.object({
  valid: z.boolean(),
  issues: z.array(mappingProfileIssueSchema),
});

export type MappingSource = z.infer<typeof mappingSourceSchema>;
export type MappingTarget = z.infer<typeof mappingTargetSchema>;
export type MappingTransformation = z.infer<typeof mappingTransformationSchema>;
export type FieldMapping = z.infer<typeof fieldMappingSchema>;
export type SupplierMappingProfile = z.infer<
  typeof supplierMappingProfileSchema
>;
export type MappingProfileIssue = z.infer<typeof mappingProfileIssueSchema>;
export type MappingProfileValidationResult = z.infer<
  typeof mappingProfileValidationResultSchema
>;

function targetIdentity(target: MappingTarget): string {
  if (target.kind === 'named-value') {
    return `${target.field}:${target.name.toLocaleLowerCase('en-US')}`;
  }
  return target.field;
}

export function validateMappingProfileAgainstSource(
  profile: SupplierMappingProfile,
  source: {
    format: z.infer<typeof sourceFormatSchema>;
    discoveredFields: string[];
  },
): MappingProfileValidationResult {
  const issues: MappingProfileIssue[] = [];
  const discoveredFields = new Set(source.discoveredFields);

  if (profile.source.format !== source.format) {
    issues.push({
      code: 'SOURCE_FORMAT_MISMATCH',
      path: 'source.format',
      message: `Profilen forventer ${profile.source.format.toUpperCase()}, men kilden er ${source.format.toUpperCase()}.`,
    });
  }

  if (
    profile.groupingSourceField !== null &&
    !discoveredFields.has(profile.groupingSourceField)
  ) {
    issues.push({
      code: 'GROUPING_SOURCE_FIELD_UNKNOWN',
      path: 'groupingSourceField',
      message: `Grupperingsfeltet "${profile.groupingSourceField}" findes ikke i kilden.`,
    });
  }

  if (
    profile.groupingSourceField !== null &&
    !profile.mappings.some(
      (mapping) =>
        mapping.sourceField === profile.groupingSourceField &&
        mapping.target.kind === 'field' &&
        mapping.target.field === 'group.externalGroupReference',
    )
  ) {
    issues.push({
      code: 'GROUPING_MAPPING_REQUIRED',
      path: 'groupingSourceField',
      message:
        'Grupperingsfeltet skal også være mappet til produktgruppens eksterne reference.',
    });
  }

  const seenTargets = new Set<string>();
  profile.mappings.forEach((mapping, index) => {
    if (!discoveredFields.has(mapping.sourceField)) {
      issues.push({
        code: 'MAPPING_SOURCE_FIELD_UNKNOWN',
        path: `mappings.${index}.sourceField`,
        message: `Kildefeltet "${mapping.sourceField}" findes ikke i kilden.`,
      });
    }

    const identity = targetIdentity(mapping.target);
    if (seenTargets.has(identity)) {
      issues.push({
        code: 'MAPPING_TARGET_DUPLICATE',
        path: `mappings.${index}.target`,
        message: 'Det samme ProductSync-felt må kun have én aktiv mapping.',
      });
    }
    seenTargets.add(identity);
  });

  return mappingProfileValidationResultSchema.parse({
    valid: issues.length === 0,
    issues,
  });
}

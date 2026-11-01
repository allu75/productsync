import type {
  MappingTarget,
  SupplierMappingProfile,
} from './mapping-profile.js';
import type {
  MappingPreviewField,
  MappingPreviewResult,
} from './mapping-preview.js';
import {
  normalizedProductGroupSchema,
  type NormalizedProductGroup,
  type NormalizedVariant,
} from './normalized-product.js';
import type { SourceLocation } from './source-document.js';
import type { TransformationValue } from './transformation-engine.js';

type SuccessfulMappingPreview = Extract<
  MappingPreviewResult,
  { success: true }
>;

export type NormalizedCandidateIssueCode =
  | 'GROUPING_VALUE_MISSING'
  | 'MAPPING_FIELD_ERROR'
  | 'TARGET_VALUE_TYPE_MISMATCH'
  | 'GROUP_FIELD_CONFLICT';

export type NormalizedCandidateIssue = {
  code: NormalizedCandidateIssueCode;
  message: string;
  sourceRecordIndex: number;
  location: SourceLocation;
  sourceField: string | null;
  targetField: string | null;
};

export type NormalizedProductCandidate = {
  candidateKey: string;
  requiresManualGrouping: boolean;
  product: NormalizedProductGroup;
  issues: NormalizedCandidateIssue[];
};

export type BuildNormalizedCandidatesResult = {
  candidateCount: number;
  issueCount: number;
  candidates: NormalizedProductCandidate[];
};

type CandidateBuilder = Omit<NormalizedProductCandidate, 'product'> & {
  product: NormalizedProductGroup;
};

function createEmptyVariant(sourceRecordIndex: number): NormalizedVariant {
  return {
    sourceRecordIndex,
    supplierSku: null,
    ean: null,
    name: null,
    attributes: [],
    description: null,
    dimensions: {
      depthMillimeters: null,
      widthMillimeters: null,
      heightMillimeters: null,
      weightGrams: null,
      volumeCubicCentimeters: null,
    },
    purchasePrice: null,
    suggestedRetailPrice: null,
    suggestedOfferPrice: null,
    supplierStock: null,
    images: [],
  };
}

function targetIdentity(target: MappingTarget): string {
  if (target.kind === 'named-value') {
    return `${target.field}:${target.name}`;
  }
  return target.field;
}

function provenanceFieldPath(
  target: MappingTarget,
  variantIndex: number,
): string {
  if (target.kind === 'named-value') {
    return target.field === 'group.specification'
      ? `specifications.${target.name}`
      : `variants.${variantIndex}.attributes.${target.name}`;
  }
  if (target.kind === 'money') {
    return `variants.${variantIndex}.purchasePrice`;
  }
  return target.field.startsWith('group.')
    ? target.field
    : `variants.${variantIndex}.${target.field.replace(/^variant\./, '')}`;
}

function asTextOrNull(value: TransformationValue): string | null | undefined {
  return value === null || typeof value === 'string' ? value : undefined;
}

function asNumberOrNull(value: TransformationValue): number | null | undefined {
  return value === null || typeof value === 'number' ? value : undefined;
}

function addIssue(
  candidate: CandidateBuilder,
  issue: NormalizedCandidateIssue,
): void {
  candidate.issues.push(issue);
}

function setConsistentGroupText(
  candidate: CandidateBuilder,
  field: 'externalGroupReference' | 'name',
  value: TransformationValue,
  context: {
    sourceRecordIndex: number;
    location: SourceLocation;
    sourceField: string;
    targetField: string;
  },
): void {
  const text = asTextOrNull(value);
  if (text === undefined) {
    addIssue(candidate, {
      code: 'TARGET_VALUE_TYPE_MISMATCH',
      message: `Målfeltet "${context.targetField}" forventer tekst.`,
      ...context,
    });
    return;
  }

  if (text === null) {
    return;
  }

  const currentValue = candidate.product[field];
  if (currentValue !== null && currentValue !== text) {
    addIssue(candidate, {
      code: 'GROUP_FIELD_CONFLICT',
      message: `Produktgruppen indeholder forskellige værdier for "${context.targetField}".`,
      ...context,
    });
    return;
  }

  candidate.product[field] = text;
}

function setVariantField(
  candidate: CandidateBuilder,
  variant: NormalizedVariant,
  field: MappingPreviewField,
  value: TransformationValue,
  context: {
    sourceRecordIndex: number;
    location: SourceLocation;
    sourceField: string;
    targetField: string;
  },
): void {
  if (field.target.kind === 'money') {
    const text = asTextOrNull(value);
    if (text === undefined) {
      addIssue(candidate, {
        code: 'TARGET_VALUE_TYPE_MISMATCH',
        message: 'Indkøbsprisen forventer valideret decimaltekst.',
        ...context,
      });
      return;
    }
    variant.purchasePrice =
      text === null
        ? null
        : {
            decimalAmount: text,
            currency: field.target.currency,
            taxBasis: field.target.taxBasis,
          };
    return;
  }

  if (field.target.kind === 'named-value') {
    const namedTarget = field.target;
    if (value === null) {
      return;
    }
    const normalizedValue =
      typeof value === 'number' ? value.toString() : value;

    if (namedTarget.field === 'variant.attribute') {
      variant.attributes.push({
        name: namedTarget.name,
        value: normalizedValue,
        unit: namedTarget.unit,
      });
      return;
    }

    const existing = candidate.product.specifications.find(
      (specification) =>
        specification.name.toLocaleLowerCase('en-US') ===
        namedTarget.name.toLocaleLowerCase('en-US'),
    );
    if (existing !== undefined && existing.value !== normalizedValue) {
      addIssue(candidate, {
        code: 'GROUP_FIELD_CONFLICT',
        message: `Produktgruppen indeholder forskellige værdier for specifikationen "${namedTarget.name}".`,
        ...context,
      });
      return;
    }
    if (existing === undefined) {
      candidate.product.specifications.push({
        name: namedTarget.name,
        value: normalizedValue,
        unit: namedTarget.unit,
      });
    }
    return;
  }

  switch (field.target.field) {
    case 'variant.supplierSku':
    case 'variant.ean':
    case 'variant.name': {
      const text = asTextOrNull(value);
      if (text === undefined) {
        addIssue(candidate, {
          code: 'TARGET_VALUE_TYPE_MISMATCH',
          message: `Målfeltet "${field.target.field}" forventer tekst.`,
          ...context,
        });
        return;
      }
      const property = field.target.field.split('.')[1] as
        'supplierSku' | 'ean' | 'name';
      variant[property] = text;
      return;
    }
    case 'variant.dimensions.depthMillimeters':
    case 'variant.dimensions.widthMillimeters':
    case 'variant.dimensions.heightMillimeters':
    case 'variant.dimensions.weightGrams': {
      const measurement = asNumberOrNull(value);
      if (measurement === undefined) {
        addIssue(candidate, {
          code: 'TARGET_VALUE_TYPE_MISMATCH',
          message: `Målfeltet "${field.target.field}" forventer en konverteret måleværdi.`,
          ...context,
        });
        return;
      }
      const property = field.target.field.split('.')[2] as
        | 'depthMillimeters'
        | 'widthMillimeters'
        | 'heightMillimeters'
        | 'weightGrams';
      variant.dimensions[property] = measurement;
      return;
    }
    case 'variant.supplierStock.status': {
      const text = asTextOrNull(value);
      const statuses = ['unavailable', 'limited', 'available', 'unknown'];
      if (text !== null && (text === undefined || !statuses.includes(text))) {
        addIssue(candidate, {
          code: 'TARGET_VALUE_TYPE_MISMATCH',
          message: 'Lagerstatus havde ikke en understøttet normaliseret værdi.',
          ...context,
        });
        return;
      }
      if (text !== null) {
        variant.supplierStock ??= {
          status: 'unknown',
          reportedQuantity: null,
          isMinimumQuantity: null,
          observedAt: null,
        };
        variant.supplierStock.status = text as
          'unavailable' | 'limited' | 'available' | 'unknown';
      }
      return;
    }
    case 'variant.supplierStock.reportedQuantity': {
      const quantity = asNumberOrNull(value);
      if (
        quantity !== null &&
        (quantity === undefined ||
          !Number.isSafeInteger(quantity) ||
          quantity < 0)
      ) {
        addIssue(candidate, {
          code: 'TARGET_VALUE_TYPE_MISMATCH',
          message: 'Rapporteret lagerantal forventer et positivt heltal.',
          ...context,
        });
        return;
      }
      if (quantity !== null) {
        variant.supplierStock ??= {
          status: 'unknown',
          reportedQuantity: null,
          isMinimumQuantity: null,
          observedAt: null,
        };
        variant.supplierStock.reportedQuantity = quantity;
      }
      return;
    }
    case 'group.externalGroupReference':
    case 'group.name':
      return;
  }
}

export function buildNormalizedProductCandidates(
  preview: SuccessfulMappingPreview,
  profile: SupplierMappingProfile,
  importRunId: string,
): BuildNormalizedCandidatesResult {
  const candidates = new Map<string, CandidateBuilder>();
  const groupingMappingIndex =
    profile.groupingSourceField === null
      ? null
      : profile.mappings.findIndex(
          (mapping) =>
            mapping.sourceField === profile.groupingSourceField &&
            mapping.target.kind === 'field' &&
            mapping.target.field === 'group.externalGroupReference',
        );

  for (const record of preview.records) {
    const groupingField =
      groupingMappingIndex === null
        ? undefined
        : record.fields.find(
            (field) => field.mappingIndex === groupingMappingIndex,
          );
    const groupingValue =
      groupingField?.result.success === true &&
      typeof groupingField.result.value === 'string' &&
      groupingField.result.value.length > 0
        ? groupingField.result.value
        : null;
    const requiresManualGrouping = groupingValue === null;
    const candidateKey =
      groupingValue === null
        ? `record:${record.sourceRecordIndex}`
        : `group:${groupingValue}`;

    let candidate = candidates.get(candidateKey);
    if (candidate === undefined) {
      candidate = {
        candidateKey,
        requiresManualGrouping,
        product: {
          supplierProfileId: profile.profileId,
          importRunId,
          externalGroupReference: null,
          mainReference: null,
          name: null,
          brand: null,
          description: null,
          specifications: [],
          images: [],
          variants: [],
          provenance: [],
        },
        issues: [],
      };
      candidates.set(candidateKey, candidate);

      if (requiresManualGrouping) {
        addIssue(candidate, {
          code: 'GROUPING_VALUE_MISSING',
          message:
            'Posten mangler en anvendelig grupperingsværdi og kræver manuel gruppering.',
          sourceRecordIndex: record.sourceRecordIndex,
          location: record.location,
          sourceField: profile.groupingSourceField,
          targetField: 'group.externalGroupReference',
        });
      }
    }

    const variantIndex = candidate.product.variants.length;
    const variant = createEmptyVariant(record.sourceRecordIndex);

    for (const field of record.fields) {
      const targetField = targetIdentity(field.target);
      if (!field.result.success) {
        addIssue(candidate, {
          code: 'MAPPING_FIELD_ERROR',
          message: field.result.error.message,
          sourceRecordIndex: record.sourceRecordIndex,
          location: record.location,
          sourceField: field.sourceField,
          targetField,
        });
        continue;
      }

      const context = {
        sourceRecordIndex: record.sourceRecordIndex,
        location: record.location,
        sourceField: field.sourceField,
        targetField,
      };

      if (
        field.target.kind === 'field' &&
        field.target.field === 'group.externalGroupReference'
      ) {
        setConsistentGroupText(
          candidate,
          'externalGroupReference',
          field.result.value,
          context,
        );
      } else if (
        field.target.kind === 'field' &&
        field.target.field === 'group.name'
      ) {
        setConsistentGroupText(candidate, 'name', field.result.value, context);
      } else {
        setVariantField(candidate, variant, field, field.result.value, context);
      }

      candidate.product.provenance.push({
        fieldPath: provenanceFieldPath(field.target, variantIndex),
        sourceRecordIndex: record.sourceRecordIndex,
        sourceField: field.sourceField,
        rawValue: field.rawValue,
        transformation:
          field.result.trace.length === 0
            ? null
            : field.result.trace.map((step) => step.kind).join(' -> '),
      });
    }

    candidate.product.variants.push(variant);
  }

  const normalizedCandidates = [...candidates.values()].map((candidate) => ({
    ...candidate,
    product: normalizedProductGroupSchema.parse(candidate.product),
  }));

  return {
    candidateCount: normalizedCandidates.length,
    issueCount: normalizedCandidates.reduce(
      (count, candidate) => count + candidate.issues.length,
      0,
    ),
    candidates: normalizedCandidates,
  };
}

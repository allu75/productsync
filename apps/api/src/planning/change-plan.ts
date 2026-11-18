import { z } from 'zod';
import {
  productCreationPlanSchema,
  type ProductCreationPlan,
} from '../adapters/prestashop/product-creation-plan.js';
import type { ConflictDecision } from '../conflicts/conflict-decision.js';
import type {
  ComparisonValue,
  FieldComparison,
} from '../conflicts/field-comparison.js';

export type DestinationReference = {
  productId: number;
  variantId: number | null;
};

export type PendingFieldComparison = {
  candidateKey: string;
  sourceVariantIndex: number;
  destination: DestinationReference;
  comparison: FieldComparison;
};

export type DraftProductCreation = {
  candidateKey: string;
  sourceVariantIndexes: number[];
  variants: ProductCreationVariant[];
  plan: ProductCreationPlan;
};

export type ProductCreationVariant = {
  sourceVariantIndex: number;
  supplierSku: string;
  ean: string | null;
  name: string | null;
  attributes: Array<{ name: string; value: string }>;
  weightGrams: number | null;
};

export type PlannedFieldUpdate = {
  decisionId: string;
  candidateKey: string;
  sourceVariantIndex: number;
  destination: DestinationReference;
  field: FieldComparison['field'];
  expectedExistingValue: ComparisonValue;
  newValue: ComparisonValue;
};

export type ChangePlanBlocker = {
  code:
    | 'UNRESOLVED_MATCH'
    | 'DECISION_REQUIRED'
    | 'DUPLICATE_DECISION'
    | 'DECISION_SNAPSHOT_MISMATCH'
    | 'ORPHAN_DECISION';
  candidateKey: string;
  sourceVariantIndex: number;
  field: FieldComparison['field'];
  message: string;
};

export type ChangePlan = {
  planId: string;
  importRunId: string;
  createdAt: string;
  status: 'blocked' | 'ready-for-approval';
  updates: PlannedFieldUpdate[];
  creations: Array<
    DraftProductCreation & {
      activation: 'inactive';
      visibility: 'none';
      availableForOrder: false;
    }
  >;
  blockers: ChangePlanBlocker[];
  summary: {
    newProducts: number;
    updatedProducts: number;
    affectedVariants: number;
    fieldChanges: number;
    keptExisting: number;
    protectedFields: number;
    informationalFields: number;
    unchangedFields: number;
    ignoredVariants: number;
    unresolvedConflicts: number;
  };
};

const comparableFieldSchema = z.enum([
  'description',
  'purchasePrice',
  'specification',
  'depthMillimeters',
  'widthMillimeters',
  'heightMillimeters',
  'weightGrams',
  'ean',
  'images',
  'salePrice',
  'categories',
  'supplierStock',
]);
const comparisonScalarSchema = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.null(),
]);
const comparisonValueSchema = z.union([
  comparisonScalarSchema,
  z.array(z.string()),
  z.record(z.string(), comparisonScalarSchema),
]);
const destinationReferenceSchema = z
  .object({
    productId: z.number().int().positive(),
    variantId: z.number().int().positive().nullable(),
  })
  .strict();
const productCreationVariantSchema = z
  .object({
    sourceVariantIndex: z.number().int().nonnegative(),
    supplierSku: z.string().trim().min(1).max(64),
    ean: z.string().trim().min(1).max(32).nullable(),
    name: z.string().trim().min(1).max(128).nullable(),
    attributes: z.array(
      z
        .object({
          name: z.string().trim().min(1).max(128),
          value: z.string().trim().min(1).max(128),
        })
        .strict(),
    ),
    weightGrams: z.number().finite().nonnegative().nullable(),
  })
  .strict();

export const changePlanSchema: z.ZodType<ChangePlan> = z
  .object({
    planId: z.string().trim().min(1).max(128),
    importRunId: z.string().trim().min(1).max(128),
    createdAt: z.iso.datetime({ offset: true }),
    status: z.enum(['blocked', 'ready-for-approval']),
    updates: z.array(
      z
        .object({
          decisionId: z.string().trim().min(1),
          candidateKey: z.string().trim().min(1),
          sourceVariantIndex: z.number().int().nonnegative(),
          destination: destinationReferenceSchema,
          field: comparableFieldSchema,
          expectedExistingValue: comparisonValueSchema,
          newValue: comparisonValueSchema,
        })
        .strict(),
    ),
    creations: z.array(
      z
        .object({
          candidateKey: z.string().trim().min(1),
          sourceVariantIndexes: z.array(z.number().int().nonnegative()),
          variants: z.array(productCreationVariantSchema).min(1),
          plan: productCreationPlanSchema,
          activation: z.literal('inactive'),
          visibility: z.literal('none'),
          availableForOrder: z.literal(false),
        })
        .strict(),
    ),
    blockers: z.array(
      z
        .object({
          code: z.enum([
            'UNRESOLVED_MATCH',
            'DECISION_REQUIRED',
            'DUPLICATE_DECISION',
            'DECISION_SNAPSHOT_MISMATCH',
            'ORPHAN_DECISION',
          ]),
          candidateKey: z.string().trim().min(1),
          sourceVariantIndex: z.number().int().nonnegative(),
          field: comparableFieldSchema,
          message: z.string().min(1),
        })
        .strict(),
    ),
    summary: z
      .object({
        newProducts: z.number().int().nonnegative(),
        updatedProducts: z.number().int().nonnegative(),
        affectedVariants: z.number().int().nonnegative(),
        fieldChanges: z.number().int().nonnegative(),
        keptExisting: z.number().int().nonnegative(),
        protectedFields: z.number().int().nonnegative(),
        informationalFields: z.number().int().nonnegative(),
        unchangedFields: z.number().int().nonnegative(),
        ignoredVariants: z.number().int().nonnegative(),
        unresolvedConflicts: z.number().int().nonnegative(),
      })
      .strict(),
  })
  .strict();

export type BuildChangePlanInput = {
  planId: string;
  importRunId: string;
  createdAt: string;
  comparisons: PendingFieldComparison[];
  decisions: ConflictDecision[];
  creations: DraftProductCreation[];
  ignoredVariantKeys?: string[];
};

function comparisonKey(
  importRunId: string,
  item: Omit<PendingFieldComparison, 'comparison'> & {
    comparison: Pick<FieldComparison, 'field'>;
  },
): string {
  return [
    importRunId,
    item.candidateKey,
    item.sourceVariantIndex,
    item.destination.productId,
    item.destination.variantId ?? 'product',
    item.comparison.field,
  ].join(':');
}

function decisionKey(decision: ConflictDecision): string {
  return comparisonKey(decision.importRunId, {
    candidateKey: decision.candidateKey,
    sourceVariantIndex: decision.sourceVariantIndex,
    destination: decision.destination,
    comparison: { field: decision.field },
  });
}

function snapshotsEqual(
  decision: ConflictDecision,
  comparison: FieldComparison,
): boolean {
  return (
    JSON.stringify(decision.comparisonSnapshot) === JSON.stringify(comparison)
  );
}

export function buildChangePlan(input: BuildChangePlanInput): ChangePlan {
  const decisionsByKey = new Map<string, ConflictDecision[]>();
  for (const decision of input.decisions) {
    const key = decisionKey(decision);
    decisionsByKey.set(key, [...(decisionsByKey.get(key) ?? []), decision]);
  }

  const consumedDecisionIds = new Set<string>();
  const blockers: ChangePlanBlocker[] = [];
  const updates: PlannedFieldUpdate[] = [];
  let keptExisting = 0;
  let protectedFields = 0;
  let informationalFields = 0;
  let unchangedFields = 0;

  for (const item of input.comparisons) {
    const key = comparisonKey(input.importRunId, item);
    const decisions = decisionsByKey.get(key) ?? [];
    const { comparison } = item;

    if (comparison.outcome === 'blocked') {
      blockers.push({
        code: 'UNRESOLVED_MATCH',
        candidateKey: item.candidateKey,
        sourceVariantIndex: item.sourceVariantIndex,
        field: comparison.field,
        message: 'Produktvarianten skal matches, før ændringen kan planlægges.',
      });
      continue;
    }

    if (comparison.outcome === 'protected') {
      for (const decision of decisions)
        consumedDecisionIds.add(decision.decisionId);
      protectedFields += 1;
      continue;
    }
    if (comparison.outcome === 'informational') {
      for (const decision of decisions)
        consumedDecisionIds.add(decision.decisionId);
      informationalFields += 1;
      continue;
    }
    if (comparison.outcome === 'unchanged') {
      for (const decision of decisions)
        consumedDecisionIds.add(decision.decisionId);
      unchangedFields += 1;
      continue;
    }

    if (decisions.length === 0) {
      blockers.push({
        code: 'DECISION_REQUIRED',
        candidateKey: item.candidateKey,
        sourceVariantIndex: item.sourceVariantIndex,
        field: comparison.field,
        message: 'Feltændringen kræver en eksplicit beslutning.',
      });
      continue;
    }
    if (decisions.length > 1) {
      for (const decision of decisions)
        consumedDecisionIds.add(decision.decisionId);
      blockers.push({
        code: 'DUPLICATE_DECISION',
        candidateKey: item.candidateKey,
        sourceVariantIndex: item.sourceVariantIndex,
        field: comparison.field,
        message: 'Feltændringen har mere end én beslutning.',
      });
      continue;
    }

    const decision = decisions[0]!;
    consumedDecisionIds.add(decision.decisionId);
    if (!snapshotsEqual(decision, comparison)) {
      blockers.push({
        code: 'DECISION_SNAPSHOT_MISMATCH',
        candidateKey: item.candidateKey,
        sourceVariantIndex: item.sourceVariantIndex,
        field: comparison.field,
        message: 'Beslutningen bygger ikke på den aktuelle feltsammenligning.',
      });
      continue;
    }

    if (decision.action === 'keep-existing') {
      keptExisting += 1;
      continue;
    }

    updates.push({
      decisionId: decision.decisionId,
      candidateKey: item.candidateKey,
      sourceVariantIndex: item.sourceVariantIndex,
      destination: structuredClone(item.destination),
      field: comparison.field,
      expectedExistingValue: structuredClone(comparison.existingValue),
      newValue: structuredClone(comparison.supplierValue),
    });
  }

  for (const decision of input.decisions) {
    if (consumedDecisionIds.has(decision.decisionId)) continue;
    blockers.push({
      code: 'ORPHAN_DECISION',
      candidateKey: decision.candidateKey,
      sourceVariantIndex: decision.sourceVariantIndex,
      field: decision.field,
      message: 'Beslutningen matcher ikke en aktuel feltsammenligning.',
    });
  }

  const creations = input.creations.map((creation) => ({
    ...structuredClone(creation),
    activation: 'inactive' as const,
    visibility: 'none' as const,
    availableForOrder: false as const,
  }));
  const updatedProducts = new Set(
    updates.map((update) => update.destination.productId),
  ).size;
  const affectedVariants = new Set([
    ...updates.map(
      (update) => `${update.candidateKey}:${update.sourceVariantIndex}`,
    ),
    ...creations.flatMap((creation) =>
      creation.sourceVariantIndexes.map(
        (index) => `${creation.candidateKey}:${index}`,
      ),
    ),
  ]).size;

  return {
    planId: input.planId,
    importRunId: input.importRunId,
    createdAt: input.createdAt,
    status: blockers.length === 0 ? 'ready-for-approval' : 'blocked',
    updates,
    creations,
    blockers,
    summary: {
      newProducts: creations.length,
      updatedProducts,
      affectedVariants,
      fieldChanges: updates.length,
      keptExisting,
      protectedFields,
      informationalFields,
      unchangedFields,
      ignoredVariants: new Set(input.ignoredVariantKeys ?? []).size,
      unresolvedConflicts: blockers.length,
    },
  };
}

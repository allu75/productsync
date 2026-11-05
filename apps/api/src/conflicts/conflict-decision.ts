import { z } from 'zod';
import type { ComparisonValue, FieldComparison } from './field-comparison.js';

export const conflictDecisionCommandSchema = z
  .object({
    action: z.enum(['keep-existing', 'use-supplier']),
    note: z.string().trim().min(1).max(1000).nullable(),
  })
  .strict();

export const conflictDecisionContextSchema = z
  .object({
    decisionId: z.string().trim().min(1),
    importRunId: z.string().trim().min(1),
    candidateKey: z.string().trim().min(1),
    sourceVariantIndex: z.number().int().nonnegative(),
    destination: z
      .object({
        productId: z.number().int().positive(),
        variantId: z.number().int().positive().nullable(),
      })
      .strict(),
    actorUserId: z.string().trim().min(1),
    decidedAt: z.iso.datetime({ offset: true }),
  })
  .strict();

export type ConflictDecisionCommand = z.infer<
  typeof conflictDecisionCommandSchema
>;
export type ConflictDecisionContext = z.infer<
  typeof conflictDecisionContextSchema
>;

export type ConflictDecision = ConflictDecisionContext & {
  field: FieldComparison['field'];
  action: ConflictDecisionCommand['action'];
  selectedValue: ComparisonValue;
  note: string | null;
  comparisonSnapshot: FieldComparison;
};

const comparisonValueSchema: z.ZodType<ComparisonValue> = z.union([
  z.null(),
  z.string(),
  z.number(),
  z.boolean(),
  z.array(z.string()),
  z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])),
]);

const fieldComparisonSchema = z
  .object({
    field: z.enum([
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
    ]),
    existingValue: comparisonValueSchema,
    supplierValue: comparisonValueSchema,
    matchAssurance: z.enum(['safe', 'manual-confirmed', 'unresolved']),
    outcome: z.enum([
      'unchanged',
      'review',
      'explicit-approval',
      'protected',
      'informational',
      'blocked',
    ]),
    reason: z.enum([
      'VALUES_EQUAL',
      'SUPPLIER_VALUE_MISSING',
      'MATCH_UNRESOLVED',
      'REGULAR_REVIEW_REQUIRED',
      'SEPARATE_APPROVAL_REQUIRED',
      'FIELD_PROTECTED',
      'MISSING_PROTECTED_FIELD_MAY_BE_FILLED',
      'SUPPLIER_STOCK_INFORMATION_ONLY',
    ]),
    approvalGroup: z
      .enum([
        'technical-data',
        'description',
        'purchase-price',
        'missing-ean',
        'missing-images',
      ])
      .nullable(),
    defaultAction: z.literal('keep-existing'),
    allowedActions: z.array(z.enum(['keep-existing', 'use-supplier'])).min(1),
  })
  .strict();

export const conflictDecisionSchema = conflictDecisionContextSchema
  .extend({
    field: fieldComparisonSchema.shape.field,
    action: conflictDecisionCommandSchema.shape.action,
    selectedValue: comparisonValueSchema,
    note: conflictDecisionCommandSchema.shape.note,
    comparisonSnapshot: fieldComparisonSchema,
  })
  .strict()
  .superRefine((decision, context) => {
    if (decision.field !== decision.comparisonSnapshot.field) {
      context.addIssue({
        code: 'custom',
        path: ['comparisonSnapshot', 'field'],
        message: 'Konfliktsnapshottet tilhører et andet felt.',
      });
    }
    if (!decision.comparisonSnapshot.allowedActions.includes(decision.action)) {
      context.addIssue({
        code: 'custom',
        path: ['action'],
        message: 'Den gemte handling er ikke tilladt af konfliktsnapshottet.',
      });
    }
    const expected =
      decision.action === 'use-supplier'
        ? decision.comparisonSnapshot.supplierValue
        : decision.comparisonSnapshot.existingValue;
    if (JSON.stringify(decision.selectedValue) !== JSON.stringify(expected)) {
      context.addIssue({
        code: 'custom',
        path: ['selectedValue'],
        message: 'Den valgte værdi stemmer ikke med handlingen.',
      });
    }
  });

export class ConflictDecisionNotAllowedError extends Error {
  readonly code = 'CONFLICT_ACTION_NOT_ALLOWED';

  constructor(action: ConflictDecisionCommand['action'], field: string) {
    super(`Handlingen "${action}" er ikke tilladt for feltet "${field}".`);
    this.name = 'ConflictDecisionNotAllowedError';
  }
}

export function recordConflictDecision(
  comparison: FieldComparison,
  commandInput: unknown,
  contextInput: unknown,
): ConflictDecision {
  const command = conflictDecisionCommandSchema.parse(commandInput);
  const context = conflictDecisionContextSchema.parse(contextInput);

  if (!comparison.allowedActions.includes(command.action)) {
    throw new ConflictDecisionNotAllowedError(command.action, comparison.field);
  }

  return {
    ...context,
    field: comparison.field,
    action: command.action,
    selectedValue: structuredClone(
      command.action === 'use-supplier'
        ? comparison.supplierValue
        : comparison.existingValue,
    ),
    note: command.note,
    comparisonSnapshot: structuredClone(comparison),
  };
}

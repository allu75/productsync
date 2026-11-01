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

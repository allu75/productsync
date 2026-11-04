import { z } from 'zod';
import type { VariantMatchResult } from './variant-matcher.js';

const matchTargetVariantSchema = z
  .object({
    productId: z.number().int().positive(),
    variantId: z.number().int().positive().nullable(),
    ean: z.string().nullable(),
    sku: z.string().nullable(),
  })
  .strict();

export const variantMatchResultSchema = z
  .object({
    candidateKey: z.string().min(1),
    sourceVariantIndex: z.number().int().nonnegative(),
    sourceRecordIndex: z.number().int().nonnegative(),
    status: z.enum(['safe-ean', 'safe-sku', 'ambiguous', 'unmatched']),
    reason: z.enum([
      'EAN_UNIQUE',
      'SKU_UNIQUE',
      'EAN_INVALID',
      'EAN_DUPLICATE',
      'SKU_DUPLICATE',
      'IDENTIFIERS_CONFLICT',
      'NO_IDENTIFIER_MATCH',
    ]),
    destination: matchTargetVariantSchema.nullable(),
    candidates: z.array(matchTargetVariantSchema),
    normalizedIdentifiers: z
      .object({
        ean: z.string().nullable(),
        sku: z.string().nullable(),
        eanValidation: z.enum([
          'valid',
          'missing',
          'invalid-format',
          'invalid-check-digit',
        ]),
      })
      .strict(),
  })
  .strict() satisfies z.ZodType<VariantMatchResult>;

const destinationIdentitySchema = z
  .object({
    productId: z.number().int().positive(),
    variantId: z.number().int().positive().nullable(),
  })
  .strict();

const noteSchema = z.string().trim().min(1).max(1000).nullable();

export const manualMatchCommandSchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('select-existing'),
      destination: destinationIdentitySchema,
      note: noteSchema,
    })
    .strict(),
  z
    .object({
      action: z.literal('create-new'),
      destination: z.null(),
      note: noteSchema,
    })
    .strict(),
  z
    .object({
      action: z.literal('ignore'),
      destination: z.null(),
      note: noteSchema,
    })
    .strict(),
]);

export const manualMatchAuditContextSchema = z
  .object({
    decisionId: z.string().trim().min(1),
    importRunId: z.string().trim().min(1),
    actorUserId: z.string().trim().min(1),
    decidedAt: z.iso.datetime({ offset: true }),
  })
  .strict();

export type ManualMatchCommand = z.infer<typeof manualMatchCommandSchema>;
export type ManualMatchAuditContext = z.infer<
  typeof manualMatchAuditContextSchema
>;

export type ManualMatchDecision = {
  decisionId: string;
  importRunId: string;
  candidateKey: string;
  sourceVariantIndex: number;
  sourceRecordIndex: number;
  actorUserId: string;
  decidedAt: string;
  action: ManualMatchCommand['action'];
  destination: { productId: number; variantId: number | null } | null;
  note: string | null;
  automaticMatchSnapshot: VariantMatchResult;
};

export const manualMatchDecisionSchema = z
  .object({
    decisionId: z.string().trim().min(1),
    importRunId: z.string().trim().min(1),
    candidateKey: z.string().min(1),
    sourceVariantIndex: z.number().int().nonnegative(),
    sourceRecordIndex: z.number().int().nonnegative(),
    actorUserId: z.string().trim().min(1),
    decidedAt: z.iso.datetime({ offset: true }),
    action: z.enum(['select-existing', 'create-new', 'ignore']),
    destination: destinationIdentitySchema.nullable(),
    note: noteSchema,
    automaticMatchSnapshot: variantMatchResultSchema,
  })
  .strict()
  .superRefine((decision, context) => {
    const destinationIsValid =
      decision.action === 'select-existing'
        ? decision.destination !== null
        : decision.destination === null;
    if (!destinationIsValid) {
      context.addIssue({
        code: 'custom',
        path: ['destination'],
        message: 'Destinationen stemmer ikke overens med matchhandlingen.',
      });
    }
    const snapshot = decision.automaticMatchSnapshot;
    if (
      snapshot.candidateKey !== decision.candidateKey ||
      snapshot.sourceVariantIndex !== decision.sourceVariantIndex ||
      snapshot.sourceRecordIndex !== decision.sourceRecordIndex
    ) {
      context.addIssue({
        code: 'custom',
        path: ['automaticMatchSnapshot'],
        message: 'Matchøjebliksbilledet tilhører en anden kildevariant.',
      });
    }
  });

export function recordManualMatchDecision(
  automaticMatch: VariantMatchResult,
  commandInput: unknown,
  auditContextInput: unknown,
): ManualMatchDecision {
  const command = manualMatchCommandSchema.parse(commandInput);
  const audit = manualMatchAuditContextSchema.parse(auditContextInput);
  const match = variantMatchResultSchema.parse(automaticMatch);

  return manualMatchDecisionSchema.parse({
    ...audit,
    candidateKey: match.candidateKey,
    sourceVariantIndex: match.sourceVariantIndex,
    sourceRecordIndex: match.sourceRecordIndex,
    action: command.action,
    destination: command.destination,
    note: command.note,
    automaticMatchSnapshot: structuredClone(match),
  });
}

import { z } from 'zod';
import type { VariantMatchResult } from './variant-matcher.js';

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

export function recordManualMatchDecision(
  automaticMatch: VariantMatchResult,
  commandInput: unknown,
  auditContextInput: unknown,
): ManualMatchDecision {
  const command = manualMatchCommandSchema.parse(commandInput);
  const audit = manualMatchAuditContextSchema.parse(auditContextInput);

  return {
    ...audit,
    candidateKey: automaticMatch.candidateKey,
    sourceVariantIndex: automaticMatch.sourceVariantIndex,
    sourceRecordIndex: automaticMatch.sourceRecordIndex,
    action: command.action,
    destination: command.destination,
    note: command.note,
    automaticMatchSnapshot: structuredClone(automaticMatch),
  };
}

import { createHash } from 'node:crypto';
import { z } from 'zod';
import { changePlanSchema, type ChangePlan } from './change-plan.js';

export const changePlanApprovalCommandSchema = z
  .object({
    confirmed: z.literal(true),
    note: z.string().trim().min(1).max(1000).nullable(),
  })
  .strict();

export const changePlanApprovalContextSchema = z
  .object({
    approvalId: z.string().trim().min(1),
    actorUserId: z.string().trim().min(1),
    approvedAt: z.iso.datetime({ offset: true }),
  })
  .strict();

export type ChangePlanApprovalCommand = z.infer<
  typeof changePlanApprovalCommandSchema
>;
export type ChangePlanApprovalContext = z.infer<
  typeof changePlanApprovalContextSchema
>;

export type ChangePlanApproval = ChangePlanApprovalContext & {
  planId: string;
  importRunId: string;
  planFingerprint: string;
  note: string | null;
  planSnapshot: ChangePlan;
};

export const changePlanApprovalSchema: z.ZodType<ChangePlanApproval> = z
  .object({
    approvalId: z.string().trim().min(1).max(128),
    actorUserId: z.string().trim().min(1).max(128),
    approvedAt: z.iso.datetime({ offset: true }),
    planId: z.string().trim().min(1).max(128),
    importRunId: z.string().trim().min(1).max(128),
    planFingerprint: z.string().regex(/^[0-9a-f]{64}$/),
    note: z.string().trim().min(1).max(1000).nullable(),
    planSnapshot: changePlanSchema,
  })
  .strict();

export class ChangePlanNotApprovableError extends Error {
  readonly code = 'CHANGE_PLAN_NOT_APPROVABLE';

  constructor() {
    super('En blokeret ændringsplan kan ikke godkendes.');
    this.name = 'ChangePlanNotApprovableError';
  }
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, nestedValue]) => [key, canonicalize(nestedValue)]),
    );
  }
  return value;
}

export function calculateChangePlanFingerprint(plan: ChangePlan): string {
  return createHash('sha256')
    .update(JSON.stringify(canonicalize(plan)))
    .digest('hex');
}

export function calculateChangePlanApprovalBasisFingerprint(
  plan: ChangePlan,
): string {
  const approvalBasis = {
    importRunId: plan.importRunId,
    status: plan.status,
    updates: plan.updates,
    creations: plan.creations,
    blockers: plan.blockers,
    summary: plan.summary,
  };
  return createHash('sha256')
    .update(JSON.stringify(canonicalize(approvalBasis)))
    .digest('hex');
}

export function approveChangePlan(
  plan: ChangePlan,
  commandInput: unknown,
  contextInput: unknown,
): ChangePlanApproval {
  const command = changePlanApprovalCommandSchema.parse(commandInput);
  const context = changePlanApprovalContextSchema.parse(contextInput);

  if (plan.status !== 'ready-for-approval' || plan.blockers.length > 0) {
    throw new ChangePlanNotApprovableError();
  }

  const planSnapshot = structuredClone(plan);
  return {
    ...context,
    planId: plan.planId,
    importRunId: plan.importRunId,
    planFingerprint: calculateChangePlanFingerprint(planSnapshot),
    note: command.note,
    planSnapshot,
  };
}

export function approvalMatchesPlan(
  approval: ChangePlanApproval,
  plan: ChangePlan,
): boolean {
  return (
    approval.planId === plan.planId &&
    approval.importRunId === plan.importRunId &&
    approval.planFingerprint === calculateChangePlanFingerprint(plan) &&
    approval.planFingerprint ===
      calculateChangePlanFingerprint(approval.planSnapshot)
  );
}

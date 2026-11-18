import type { Kysely, Selectable } from 'kysely';
import {
  approvalMatchesPlan,
  calculateChangePlanFingerprint,
  changePlanApprovalSchema,
  type ChangePlanApproval,
} from '../planning/change-plan-approval.js';
import { changePlanSchema, type ChangePlan } from '../planning/change-plan.js';
import type {
  ChangePlanApprovals,
  ChangePlans,
  DB,
  JsonValue,
} from './generated.js';

type ChangePlanRow = Selectable<ChangePlans>;
type ChangePlanApprovalRow = Selectable<ChangePlanApprovals>;

export type ApprovedChangePlanSummary = {
  planId: string;
  importRunId: string;
  status: ChangePlan['status'];
  approvedAt: string;
  note: string | null;
  fieldChanges: number;
  creations: number;
  blockers: number;
};

export class ChangePlanPersistenceConflictError extends Error {
  readonly code = 'CHANGE_PLAN_PERSISTENCE_CONFLICT';

  constructor(message: string) {
    super(message);
    this.name = 'ChangePlanPersistenceConflictError';
  }
}

export class StoredChangePlanInvalidError extends Error {
  readonly code = 'STORED_CHANGE_PLAN_INVALID';

  constructor(message: string) {
    super(message);
    this.name = 'StoredChangePlanInvalidError';
  }
}

export function parseStoredJson(value: JsonValue | string): unknown {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    throw new StoredChangePlanInvalidError(
      'Databasen indeholdt et ugyldigt JSON-dokument.',
    );
  }
}

export function encodeChangePlanRow(planInput: ChangePlan) {
  const plan = changePlanSchema.parse(planInput);
  return {
    id: plan.planId,
    import_run_id: plan.importRunId,
    status: plan.status,
    created_at: new Date(plan.createdAt),
    content_hash: calculateChangePlanFingerprint(plan),
    document_json: JSON.stringify(plan),
  };
}

export function decodeChangePlanRow(row: ChangePlanRow): ChangePlan {
  const parsed = changePlanSchema.safeParse(parseStoredJson(row.document_json));
  if (!parsed.success) {
    throw new StoredChangePlanInvalidError(
      'Den gemte ændringsplan havde et ugyldigt dokumentformat.',
    );
  }

  const plan = parsed.data;
  if (
    row.id !== plan.planId ||
    row.import_run_id !== plan.importRunId ||
    row.status !== plan.status ||
    row.content_hash !== calculateChangePlanFingerprint(plan)
  ) {
    throw new StoredChangePlanInvalidError(
      'Den gemte ændringsplan stemte ikke overens med sine databasefelter.',
    );
  }
  return plan;
}

export function encodeChangePlanApprovalRow(approvalInput: ChangePlanApproval) {
  const approval = changePlanApprovalSchema.parse(approvalInput);
  if (!approvalMatchesPlan(approval, approval.planSnapshot)) {
    throw new ChangePlanPersistenceConflictError(
      'Godkendelsen stemte ikke overens med sit planøjebliksbillede.',
    );
  }
  return {
    id: approval.approvalId,
    plan_id: approval.planId,
    actor_user_id: approval.actorUserId,
    approved_at: new Date(approval.approvedAt),
    note: approval.note,
    plan_fingerprint: approval.planFingerprint,
    plan_snapshot_json: JSON.stringify(approval.planSnapshot),
  };
}

export function decodeChangePlanApprovalRow(
  row: ChangePlanApprovalRow,
): ChangePlanApproval {
  const planSnapshot = changePlanSchema.safeParse(
    parseStoredJson(row.plan_snapshot_json),
  );
  if (!planSnapshot.success) {
    throw new StoredChangePlanInvalidError(
      'Det gemte godkendelsesøjebliksbillede havde et ugyldigt format.',
    );
  }
  const approval = changePlanApprovalSchema.safeParse({
    approvalId: row.id,
    actorUserId: row.actor_user_id,
    approvedAt: row.approved_at.toISOString(),
    planId: row.plan_id,
    importRunId: planSnapshot.data.importRunId,
    planFingerprint: row.plan_fingerprint,
    note: row.note,
    planSnapshot: planSnapshot.data,
  });

  if (
    !approval.success ||
    !approvalMatchesPlan(approval.data, approval.data.planSnapshot)
  ) {
    throw new StoredChangePlanInvalidError(
      'Den gemte godkendelse stemte ikke overens med planøjebliksbilledet.',
    );
  }
  return approval.data;
}

export async function findChangePlan(
  database: Kysely<DB>,
  planId: string,
): Promise<ChangePlan | null> {
  const row = await database
    .selectFrom('change_plans')
    .selectAll()
    .where('id', '=', planId)
    .executeTakeFirst();
  return row ? decodeChangePlanRow(row) : null;
}

export async function saveChangePlan(
  database: Kysely<DB>,
  plan: ChangePlan,
): Promise<ChangePlan> {
  const encoded = encodeChangePlanRow(plan);
  const existing = await findChangePlan(database, plan.planId);
  if (existing) {
    if (calculateChangePlanFingerprint(existing) !== encoded.content_hash) {
      throw new ChangePlanPersistenceConflictError(
        'Plan-id findes allerede med et andet indhold.',
      );
    }
    return existing;
  }

  await database.insertInto('change_plans').values(encoded).executeTakeFirst();
  return structuredClone(plan);
}

export async function findChangePlanApproval(
  database: Kysely<DB>,
  planId: string,
): Promise<ChangePlanApproval | null> {
  const row = await database
    .selectFrom('change_plan_approvals')
    .selectAll()
    .where('plan_id', '=', planId)
    .executeTakeFirst();
  return row ? decodeChangePlanApprovalRow(row) : null;
}

export async function listApprovedChangePlans(
  database: Kysely<DB>,
  actorUserId: string,
): Promise<ApprovedChangePlanSummary[]> {
  const rows = await database
    .selectFrom('change_plan_approvals')
    .innerJoin(
      'change_plans',
      'change_plans.id',
      'change_plan_approvals.plan_id',
    )
    .select([
      'change_plans.id as plan_id',
      'change_plans.document_json',
      'change_plan_approvals.approved_at',
      'change_plan_approvals.note',
    ])
    .where('change_plan_approvals.actor_user_id', '=', actorUserId)
    .orderBy('change_plan_approvals.approved_at', 'desc')
    .limit(50)
    .execute();

  return rows.flatMap((row): ApprovedChangePlanSummary[] => {
    const parsed = changePlanSchema.safeParse(
      parseStoredJson(row.document_json),
    );
    if (!parsed.success) {
      console.warn(
        `Approved change plan ${row.plan_id} was skipped because its stored format is incompatible.`,
        parsed.error.issues.map((issue) => issue.path.join('.')),
      );
      return [];
    }
    const plan = parsed.data;
    return [
      {
        planId: plan.planId,
        importRunId: plan.importRunId,
        status: plan.status,
        approvedAt: row.approved_at.toISOString(),
        note: row.note,
        fieldChanges: plan.summary.fieldChanges,
        creations: plan.summary.newProducts,
        blockers: plan.blockers.length,
      },
    ];
  });
}

async function saveChangePlanApproval(
  database: Kysely<DB>,
  plan: ChangePlan,
  approval: ChangePlanApproval,
): Promise<ChangePlanApproval> {
  if (!approvalMatchesPlan(approval, plan)) {
    throw new ChangePlanPersistenceConflictError(
      'Godkendelsen matcher ikke den plan, der skal gemmes.',
    );
  }
  const storedPlan = await findChangePlan(database, plan.planId);
  if (
    !storedPlan ||
    calculateChangePlanFingerprint(storedPlan) !== approval.planFingerprint
  ) {
    throw new ChangePlanPersistenceConflictError(
      'Godkendelsen refererer ikke til den gemte planversion.',
    );
  }

  const existing = await findChangePlanApproval(database, plan.planId);
  if (existing) {
    if (
      existing.approvalId !== approval.approvalId ||
      JSON.stringify(existing.planSnapshot) !==
        JSON.stringify(approval.planSnapshot)
    ) {
      throw new ChangePlanPersistenceConflictError(
        'Planen har allerede en anden godkendelse.',
      );
    }
    return existing;
  }

  await database
    .insertInto('change_plan_approvals')
    .values(encodeChangePlanApprovalRow(approval))
    .executeTakeFirst();
  return structuredClone(approval);
}

export async function saveApprovedChangePlan(
  database: Kysely<DB>,
  plan: ChangePlan,
  approval: ChangePlanApproval,
): Promise<ChangePlanApproval> {
  return database.transaction().execute(async (transaction) => {
    await saveChangePlan(transaction, plan);
    return saveChangePlanApproval(transaction, plan, approval);
  });
}

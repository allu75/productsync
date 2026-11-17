import { loadEnvironment } from '../config/env.js';
import { compareField } from '../conflicts/field-comparison.js';
import { recordConflictDecision } from '../conflicts/conflict-decision.js';
import { recordManualMatchDecision } from '../matching/manual-match-decision.js';
import type { VariantMatchResult } from '../matching/variant-matcher.js';
import { approveChangePlan } from '../planning/change-plan-approval.js';
import { buildChangePlan } from '../planning/change-plan.js';
import { saveApprovedChangePlan } from './change-plan-repository.js';
import { saveConflictDecision } from './conflict-decision-repository.js';
import { createDatabase } from './database.js';
import { saveManualMatchDecision } from './manual-match-decision-repository.js';
import {
  completeStoredSyncRun,
  recordStoredSyncActionResult,
  startStoredSyncRun,
} from './sync-run-lifecycle-repository.js';
import { createPreparedSyncRun } from './sync-run-repository.js';

function argument(name: string): string | null {
  const index = process.argv.indexOf(name);
  return index >= 0 ? (process.argv[index + 1] ?? null) : null;
}

function storedJson(value: unknown): unknown {
  return typeof value === 'string' ? JSON.parse(value) : value;
}

const email = argument('--email')?.trim().toLocaleLowerCase('en-US');
if (!email) throw new Error('Angiv en aktiv brugers e-mail med --email.');

const database = createDatabase(loadEnvironment());
const suffix = Date.now().toString();
const importRunId = `audit-import-${suffix}`;
const matchDecisionId = `audit-match-${suffix}`;
const conflictDecisionId = `audit-conflict-${suffix}`;
const planId = `audit-plan-${suffix}`;
const approvalId = `audit-approval-${suffix}`;
const runId = `audit-run-${suffix}`;
const candidateKey = 'group:AUDIT-CHECK';
const destination = { productId: 20, variantId: null };
const baseTime = Date.now();
const at = (offset: number) => new Date(baseTime + offset).toISOString();

try {
  const actor = await database
    .selectFrom('users')
    .select(['id', 'active'])
    .where('email', '=', email)
    .executeTakeFirst();
  if (!actor || actor.active !== 1) {
    throw new Error('Den angivne aktive brugerkonto blev ikke fundet.');
  }

  const automaticMatch: VariantMatchResult = {
    candidateKey,
    sourceVariantIndex: 0,
    sourceRecordIndex: 1,
    status: 'ambiguous',
    reason: 'SKU_DUPLICATE',
    destination: null,
    candidates: [
      { productId: 20, variantId: null, ean: null, sku: 'AUDIT-SKU' },
      { productId: 21, variantId: null, ean: null, sku: 'AUDIT-SKU' },
    ],
    normalizedIdentifiers: {
      ean: null,
      sku: 'AUDIT-SKU',
      eanValidation: 'missing',
    },
  };
  const matchDecision = recordManualMatchDecision(
    automaticMatch,
    {
      action: 'select-existing',
      destination,
      note: 'Midlertidig samlet auditkontrol.',
    },
    {
      decisionId: matchDecisionId,
      importRunId,
      actorUserId: actor.id,
      decidedAt: at(1_000),
    },
  );
  await saveManualMatchDecision(database, matchDecision);

  const comparison = compareField({
    field: 'description',
    existingValue: 'Før auditkontrollen',
    supplierValue: 'Efter auditkontrollen',
    matchAssurance: 'manual-confirmed',
  });
  const conflictDecision = recordConflictDecision(
    comparison,
    { action: 'use-supplier', note: 'Godkendt i samlet auditkontrol.' },
    {
      decisionId: conflictDecisionId,
      importRunId,
      candidateKey,
      sourceVariantIndex: 0,
      destination,
      actorUserId: actor.id,
      decidedAt: at(2_000),
    },
  );
  await saveConflictDecision(database, conflictDecision);

  const plan = buildChangePlan({
    planId,
    importRunId,
    createdAt: at(3_000),
    comparisons: [
      {
        candidateKey,
        sourceVariantIndex: 0,
        destination,
        comparison,
      },
    ],
    decisions: [conflictDecision],
    creations: [],
  });
  const approval = approveChangePlan(
    plan,
    { confirmed: true, note: 'Samlet auditkontrol godkendt.' },
    {
      approvalId,
      actorUserId: actor.id,
      approvedAt: at(4_000),
    },
  );
  await saveApprovedChangePlan(database, plan, approval);

  const prepared = await createPreparedSyncRun(database, planId, {
    runId,
    initiatedByUserId: actor.id,
    preparedAt: at(5_000),
    retryOfRunId: null,
  });
  await startStoredSyncRun(database, runId, {
    actorUserId: actor.id,
    startedAt: at(6_000),
  });
  await recordStoredSyncActionResult(
    database,
    runId,
    {
      actionId: prepared.actions[0]!.actionId,
      status: 'succeeded',
      error: null,
    },
    { startedAt: at(7_000), completedAt: at(8_000) },
  );
  await completeStoredSyncRun(database, runId, {
    completedAt: at(9_000),
  });

  const [matchRow, conflictRow, planRow, approvalRow, runRow, actionRow] =
    await Promise.all([
      database
        .selectFrom('manual_match_decisions')
        .selectAll()
        .where('id', '=', matchDecisionId)
        .executeTakeFirst(),
      database
        .selectFrom('conflict_decisions')
        .selectAll()
        .where('id', '=', conflictDecisionId)
        .executeTakeFirst(),
      database
        .selectFrom('change_plans')
        .selectAll()
        .where('id', '=', planId)
        .executeTakeFirst(),
      database
        .selectFrom('change_plan_approvals')
        .selectAll()
        .where('id', '=', approvalId)
        .executeTakeFirst(),
      database
        .selectFrom('sync_runs')
        .selectAll()
        .where('id', '=', runId)
        .executeTakeFirst(),
      database
        .selectFrom('sync_run_actions')
        .selectAll()
        .where('run_id', '=', runId)
        .executeTakeFirst(),
    ]);

  const storedPlan = storedJson(planRow?.document_json) as
    | { updates?: Array<{ decisionId?: string }> }
    | undefined;
  const storedApprovalPlan = storedJson(approvalRow?.plan_snapshot_json) as
    | { planId?: string }
    | undefined;
  const storedAction = storedJson(actionRow?.action_json) as
    | { decisionId?: string; candidateKey?: string }
    | undefined;
  const chainIsComplete =
    matchRow?.import_run_id === importRunId &&
    matchRow.candidate_key === candidateKey &&
    matchRow.actor_user_id === actor.id &&
    matchRow.decided_at.toISOString() === at(1_000) &&
    conflictRow?.import_run_id === importRunId &&
    conflictRow.candidate_key === candidateKey &&
    conflictRow.actor_user_id === actor.id &&
    conflictRow.decided_at.toISOString() === at(2_000) &&
    storedPlan?.updates?.[0]?.decisionId === conflictDecisionId &&
    approvalRow?.actor_user_id === actor.id &&
    approvalRow.approved_at.toISOString() === at(4_000) &&
    storedApprovalPlan?.planId === planId &&
    runRow?.plan_id === planId &&
    runRow.approval_id === approvalId &&
    runRow.initiated_by_user_id === actor.id &&
    runRow.started_by_user_id === actor.id &&
    runRow.prepared_at.toISOString() === at(5_000) &&
    runRow.started_at?.toISOString() === at(6_000) &&
    runRow.completed_at?.toISOString() === at(9_000) &&
    runRow.status === 'completed' &&
    actionRow?.status === 'succeeded' &&
    actionRow.started_at?.toISOString() === at(7_000) &&
    actionRow.completed_at?.toISOString() === at(8_000) &&
    storedAction?.decisionId === conflictDecisionId &&
    storedAction.candidateKey === candidateKey;

  if (!chainIsComplete) {
    throw new Error('Den gemte auditkæde var ufuldstændig eller modstridende.');
  }

  console.log(
    `Auditkæde ${runId}: bruger, matchbeslutning, konfliktvalg, godkendt plan, udført handling og resultat blev genlæst med sammenhængende id'er og tidsstempler. Ingen PrestaShop-skrivning blev udført.`,
  );
} finally {
  await database
    .deleteFrom('sync_run_actions')
    .where('run_id', '=', runId)
    .execute();
  await database.deleteFrom('sync_runs').where('id', '=', runId).execute();
  await database
    .deleteFrom('change_plan_approvals')
    .where('id', '=', approvalId)
    .execute();
  await database.deleteFrom('change_plans').where('id', '=', planId).execute();
  await database
    .deleteFrom('conflict_decisions')
    .where('id', '=', conflictDecisionId)
    .execute();
  await database
    .deleteFrom('manual_match_decisions')
    .where('id', '=', matchDecisionId)
    .execute();
  await database.destroy();
}

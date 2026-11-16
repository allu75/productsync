import { loadEnvironment } from '../config/env.js';
import { recordConflictDecision } from '../conflicts/conflict-decision.js';
import { compareField } from '../conflicts/field-comparison.js';
import { approveChangePlan } from '../planning/change-plan-approval.js';
import { buildChangePlan } from '../planning/change-plan.js';
import { saveApprovedChangePlan } from './change-plan-repository.js';
import { createDatabase } from './database.js';
import {
  completeStoredSyncRun,
  recordStoredSyncActionResult,
  startStoredSyncRun,
} from './sync-run-lifecycle-repository.js';
import {
  createPreparedSyncRun,
  findPreparedSyncRun,
  SyncRunPersistenceConflictError,
} from './sync-run-repository.js';

const database = createDatabase(loadEnvironment());
const suffix = `${Date.now()}`;
const planId = `sync-run-check-plan-${suffix}`;
const approvalId = `sync-run-check-approval-${suffix}`;
const runId = `sync-run-check-${suffix}`;
const retryRunId = `sync-run-check-retry-${suffix}`;
const destination = { productId: 20, variantId: null };
const comparison = compareField({
  field: 'description',
  existingValue: 'Før repository-kontrollen',
  supplierValue: 'Efter repository-kontrollen',
  matchAssurance: 'safe',
});
const decision = recordConflictDecision(
  comparison,
  { action: 'use-supplier', note: 'Midlertidig repository-kontrol.' },
  {
    decisionId: `sync-run-check-decision-${suffix}`,
    importRunId: `sync-run-check-import-${suffix}`,
    candidateKey: 'repository-check:product-20',
    sourceVariantIndex: 0,
    destination,
    actorUserId: 'local-sync-run-check',
    decidedAt: new Date().toISOString(),
  },
);
const plan = buildChangePlan({
  planId,
  importRunId: `sync-run-check-import-${suffix}`,
  createdAt: new Date().toISOString(),
  comparisons: [
    {
      candidateKey: 'repository-check:product-20',
      sourceVariantIndex: 0,
      destination,
      comparison,
    },
  ],
  decisions: [decision],
  creations: [],
});
const approval = approveChangePlan(
  plan,
  { confirmed: true, note: 'Midlertidig repository-kontrol.' },
  {
    approvalId,
    actorUserId: 'local-sync-run-check',
    approvedAt: new Date().toISOString(),
  },
);
const preparedAt = new Date().toISOString();

try {
  await saveApprovedChangePlan(database, plan, approval);
  const context = {
    runId,
    initiatedByUserId: 'local-sync-run-check',
    preparedAt,
    retryOfRunId: null,
  };
  const first = await createPreparedSyncRun(database, planId, context);
  const duplicate = await createPreparedSyncRun(database, planId, context);
  const loaded = await findPreparedSyncRun(database, runId);
  if (
    !loaded ||
    first.runId !== duplicate.runId ||
    loaded.actions.length !== 1
  ) {
    throw new Error(
      'Repositorykontrollen kunne ikke genindlæse kørslen korrekt.',
    );
  }

  try {
    await createPreparedSyncRun(database, planId, {
      ...context,
      initiatedByUserId: 'changed-user',
    });
    throw new Error('Repositoryet accepterede samme run-id med andet indhold.');
  } catch (error) {
    if (!(error instanceof SyncRunPersistenceConflictError)) throw error;
  }

  const startedAt = new Date(Date.now() + 1_000).toISOString();
  const actionStartedAt = new Date(Date.now() + 2_000).toISOString();
  const actionCompletedAt = new Date(Date.now() + 3_000).toISOString();
  const completedAt = new Date(Date.now() + 4_000).toISOString();
  const startContext = {
    startedAt,
    actorUserId: context.initiatedByUserId,
  };
  await startStoredSyncRun(database, runId, startContext);
  await startStoredSyncRun(database, runId, startContext);
  const resultCommand = {
    actionId: first.actions[0]!.actionId,
    status: 'failed' as const,
    error: {
      code: 'SIMULATED_FAILURE',
      message: 'Simuleret fejl uden ekstern skrivning.',
    },
  };
  const resultContext = {
    startedAt: actionStartedAt,
    completedAt: actionCompletedAt,
  };
  await recordStoredSyncActionResult(
    database,
    runId,
    resultCommand,
    resultContext,
  );
  await recordStoredSyncActionResult(
    database,
    runId,
    resultCommand,
    resultContext,
  );
  const completed = await completeStoredSyncRun(database, runId, {
    completedAt,
  });
  const completedAgain = await completeStoredSyncRun(database, runId, {
    completedAt,
  });
  if (
    completed.status !== 'failed' ||
    completedAgain.summary.failedActions !== 1
  ) {
    throw new Error('Kørslens afsluttede resultat blev ikke gemt korrekt.');
  }

  const retry = await createPreparedSyncRun(database, planId, {
    ...context,
    runId: retryRunId,
    retryOfRunId: runId,
  });
  if (
    retry.retryOfRunId !== runId ||
    retry.actions.length !== 1 ||
    retry.actions[0]?.status !== 'pending'
  ) {
    throw new Error('Det selektive retry blev ikke gemt korrekt.');
  }

  console.log(
    `Kørsel ${runId}: planens handling fejlede kontrolleret; retry ${retryRunId} indeholder kun den fejlede handling og refererer korrekt til originalen. Ingen PrestaShop-skrivning blev udført.`,
  );
} finally {
  await database
    .deleteFrom('sync_run_actions')
    .where('run_id', 'in', [retryRunId, runId])
    .execute();
  await database.deleteFrom('sync_runs').where('id', '=', retryRunId).execute();
  await database.deleteFrom('sync_runs').where('id', '=', runId).execute();
  await database
    .deleteFrom('change_plan_approvals')
    .where('plan_id', '=', planId)
    .execute();
  await database.deleteFrom('change_plans').where('id', '=', planId).execute();
  await database.destroy();
}

import { loadEnvironment } from '../config/env.js';
import { recordConflictDecision } from '../conflicts/conflict-decision.js';
import { compareField } from '../conflicts/field-comparison.js';
import { approveChangePlan } from '../planning/change-plan-approval.js';
import { buildChangePlan } from '../planning/change-plan.js';
import { executeStoredDescriptionRun } from '../synchronization/description-run-orchestrator.js';
import { saveApprovedChangePlan } from './change-plan-repository.js';
import { createDatabase } from './database.js';
import { createPreparedSyncRun } from './sync-run-repository.js';

const database = createDatabase(loadEnvironment());
const suffix = `${Date.now()}`;
const planId = `description-run-check-plan-${suffix}`;
const approvalId = `description-run-check-approval-${suffix}`;
const runId = `description-run-check-${suffix}`;
const importRunId = `description-run-check-import-${suffix}`;
const destination = { productId: 20, variantId: null };
const comparison = compareField({
  field: 'description',
  existingValue: 'Simuleret før-værdi',
  supplierValue: 'Simuleret ny værdi',
  matchAssurance: 'safe',
});
const decision = recordConflictDecision(
  comparison,
  { action: 'use-supplier', note: 'Midlertidig orkestreringskontrol.' },
  {
    decisionId: `description-run-check-decision-${suffix}`,
    importRunId,
    candidateKey: 'orchestrator-check:product-20',
    sourceVariantIndex: 0,
    destination,
    actorUserId: 'local-orchestrator-check',
    decidedAt: new Date().toISOString(),
  },
);
const plan = buildChangePlan({
  planId,
  importRunId,
  createdAt: new Date().toISOString(),
  comparisons: [
    {
      candidateKey: 'orchestrator-check:product-20',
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
  { confirmed: true, note: 'Midlertidig orkestreringskontrol.' },
  {
    approvalId,
    actorUserId: 'local-orchestrator-check',
    approvedAt: new Date().toISOString(),
  },
);
let simulatedDescription = 'Simuleret før-værdi';
let patchCount = 0;
const fetchImplementation: typeof fetch = async (url, init) => {
  const requestedUrl = url instanceof Request ? new URL(url.url) : new URL(url);
  if (requestedUrl.pathname === '/api/') {
    return new Response('<prestashop />', {
      headers: { 'PSWS-Version': '9.2.1' },
    });
  }
  if (init?.method === 'PATCH') {
    patchCount += 1;
    simulatedDescription = 'Simuleret ny værdi';
    return new Response('', { status: 200 });
  }
  return Response.json({
    products: [{ id: 20, description: simulatedDescription }],
  });
};
const baseTime = Date.now() + 1_000;
const times = [0, 1, 2, 3].map((offset) =>
  new Date(baseTime + offset * 1_000).toISOString(),
);

try {
  await saveApprovedChangePlan(database, plan, approval);
  await createPreparedSyncRun(database, planId, {
    runId,
    initiatedByUserId: 'local-orchestrator-check',
    preparedAt: new Date().toISOString(),
    retryOfRunId: null,
  });
  const progress = await executeStoredDescriptionRun({
    database,
    connection: {
      baseUrl: 'http://simulated-prestashop.local',
      apiKey: 'S'.repeat(32),
      languageId: 1,
    },
    runId,
    actorUserId: 'local-orchestrator-check',
    fetchImplementation,
    now: () => times.shift()!,
  });
  const action = await database
    .selectFrom('sync_run_actions')
    .select(['status', 'error_code', 'error_message'])
    .where('run_id', '=', runId)
    .executeTakeFirst();
  if (
    progress.status !== 'completed' ||
    progress.summary.succeededActions !== 1 ||
    action?.status !== 'succeeded' ||
    action.error_code !== null ||
    action.error_message !== null ||
    patchCount !== 1 ||
    simulatedDescription !== 'Simuleret ny værdi'
  ) {
    throw new Error('Orkestreringskontrollen gav et uventet slutresultat.');
  }
  console.log(
    `Kørsel ${runId}: gemt plan, simuleret PrestaShop-PATCH, handlingsresultat og slutstatus "completed" blev verificeret ende-til-ende. Ingen live PrestaShop-skrivning blev udført.`,
  );
} finally {
  await database
    .deleteFrom('sync_run_actions')
    .where('run_id', '=', runId)
    .execute();
  await database.deleteFrom('sync_runs').where('id', '=', runId).execute();
  await database
    .deleteFrom('change_plan_approvals')
    .where('plan_id', '=', planId)
    .execute();
  await database.deleteFrom('change_plans').where('id', '=', planId).execute();
  await database.destroy();
}

import { writeFile } from 'node:fs/promises';
import { loadPrestaShopEnvironment } from '../adapters/prestashop/config.js';
import { buildPrestaShopMatchTargetIndex } from '../adapters/prestashop/match-target-index.js';
import { approveChangePlan } from '../planning/change-plan-approval.js';
import type { ChangePlan } from '../planning/change-plan.js';
import { loadEnvironment } from '../config/env.js';
import { saveApprovedChangePlan } from '../db/change-plan-repository.js';
import { createDatabase } from '../db/database.js';
import {
  completeStoredSyncRun,
  recordStoredSyncActionResult,
  startStoredSyncRun,
} from '../db/sync-run-lifecycle-repository.js';
import { createPreparedSyncRun } from '../db/sync-run-repository.js';
import { buildFinalUsabilityCsv } from './final-usability-fixture.js';

const emailIndex = process.argv.indexOf('--email');
const email = emailIndex >= 0 ? process.argv[emailIndex + 1] : undefined;
if (!email) {
  throw new Error('Angiv testpersonens konto med --email <adresse>.');
}

const database = createDatabase(loadEnvironment());
try {
  const user = await database
    .selectFrom('users')
    .select(['id', 'active'])
    .where('email', '=', email.trim().toLowerCase())
    .executeTakeFirst();
  if (!user || user.active !== 1) {
    throw new Error('Testpersonen skal have en aktiv personlig konto.');
  }

  const prestaShop = loadPrestaShopEnvironment();
  const index = await buildPrestaShopMatchTargetIndex({
    baseUrl: prestaShop.PRESTASHOP_BASE_URL,
    apiKey: prestaShop.PRESTASHOP_API_KEY,
    languageId: prestaShop.PRESTASHOP_LANGUAGE_ID,
  });
  const fixture = buildFinalUsabilityCsv(index.destinations);
  const output = new URL(
    '../../../../samples/csv/final-usability-test.local.csv',
    import.meta.url,
  );
  await writeFile(output, fixture.content, 'utf8');

  const suffix = `${Date.now()}`;
  const planId = `usability-plan-${suffix}`;
  const approvalId = `usability-approval-${suffix}`;
  const runId = `usability-partial-run-${suffix}`;
  const now = Date.now();
  const iso = (offset: number) => new Date(now + offset).toISOString();
  const plan: ChangePlan = {
    planId,
    importRunId: `usability-import-${suffix}`,
    createdAt: iso(0),
    status: 'ready-for-approval',
    updates: [
      {
        decisionId: `usability-decision-1-${suffix}`,
        candidateKey: 'usability:result:1',
        sourceVariantIndex: 0,
        destination: { productId: fixture.eanTarget.productId, variantId: null },
        field: 'description',
        expectedExistingValue: 'Testværdi før kørsel 1',
        newValue: 'Testværdi efter kørsel 1',
      },
      {
        decisionId: `usability-decision-2-${suffix}`,
        candidateKey: 'usability:result:2',
        sourceVariantIndex: 0,
        destination: { productId: fixture.skuTarget.productId, variantId: null },
        field: 'description',
        expectedExistingValue: 'Testværdi før kørsel 2',
        newValue: 'Testværdi efter kørsel 2',
      },
    ],
    creations: [],
    blockers: [],
    summary: {
      newProducts: 0,
      updatedProducts: 2,
      affectedVariants: 2,
      fieldChanges: 2,
      keptExisting: 0,
      protectedFields: 0,
      informationalFields: 0,
      unchangedFields: 0,
      ignoredVariants: 0,
      unresolvedConflicts: 0,
    },
  };
  const approval = approveChangePlan(
    plan,
    { confirmed: true, note: 'Kontrolleret brugertest; ingen live-skrivning.' },
    { approvalId, actorUserId: user.id, approvedAt: iso(1_000) },
  );
  await saveApprovedChangePlan(database, plan, approval);
  const prepared = await createPreparedSyncRun(database, planId, {
    runId,
    initiatedByUserId: user.id,
    preparedAt: iso(2_000),
    retryOfRunId: null,
  });
  await startStoredSyncRun(database, runId, {
    actorUserId: user.id,
    startedAt: iso(3_000),
  });
  await recordStoredSyncActionResult(
    database,
    runId,
    { actionId: prepared.actions[0]!.actionId, status: 'succeeded', error: null },
    { startedAt: iso(4_000), completedAt: iso(5_000) },
  );
  await recordStoredSyncActionResult(
    database,
    runId,
    {
      actionId: prepared.actions[1]!.actionId,
      status: 'failed',
      error: {
        code: 'USABILITY_SIMULATED_FAILURE',
        message: 'Simuleret testfejl; ingen PrestaShop-skrivning blev udført.',
      },
    },
    { startedAt: iso(6_000), completedAt: iso(7_000) },
  );
  await completeStoredSyncRun(database, runId, { completedAt: iso(8_000) });

  console.log(`Testfil: ${output.pathname}`);
  console.log(
    `Testkørsel: ${runId} med én gennemført og én simuleret fejlet handling.`,
  );
  console.log(
    'Opsætningen læste PrestaShop, men udførte ingen skrivning. Start ikke genforsøget under brugertesten.',
  );
} finally {
  await database.destroy();
}

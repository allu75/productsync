import { loadPrestaShopWriteEnvironment } from '../adapters/prestashop/config.js';
import { readPrestaShopProductDescription } from '../adapters/prestashop/freshness.js';
import { readWriteSpikeProductDefaults } from '../adapters/prestashop/product-defaults.js';
import { WRITE_SPIKE_REFERENCE } from '../adapters/prestashop/write-spike.js';
import { loadEnvironment } from '../config/env.js';
import { recordConflictDecision } from '../conflicts/conflict-decision.js';
import { compareField } from '../conflicts/field-comparison.js';
import { approveChangePlan } from '../planning/change-plan-approval.js';
import { buildChangePlan } from '../planning/change-plan.js';
import { saveApprovedChangePlan } from '../db/change-plan-repository.js';
import { createDatabase } from '../db/database.js';
import { createPreparedSyncRun } from '../db/sync-run-repository.js';
import { executeStoredDescriptionRun } from './description-run-orchestrator.js';

if (!process.argv.includes('--confirm-live-write')) {
  throw new Error(
    'Live-skrivning er ikke bekræftet. Tilføj --confirm-live-write for at fortsætte.',
  );
}

const environment = loadEnvironment();
const prestaShopEnvironment = loadPrestaShopWriteEnvironment();
const connection = {
  baseUrl: prestaShopEnvironment.PRESTASHOP_BASE_URL,
  apiKey: prestaShopEnvironment.PRESTASHOP_WRITE_API_KEY,
  languageId: prestaShopEnvironment.PRESTASHOP_LANGUAGE_ID,
};
const database = createDatabase(environment);
const suffix = `${Date.now()}`;
const importRunId = `description-live-import-${suffix}`;
const planId = `description-live-plan-${suffix}`;
const approvalId = `description-live-approval-${suffix}`;
const runId = `description-live-run-${suffix}`;

try {
  const product = await readWriteSpikeProductDefaults(connection);
  if (product.reference !== WRITE_SPIKE_REFERENCE || product.active) {
    throw new Error(
      'Live-kontrollen må kun anvende det dedikerede inaktive ProductSync-testprodukt.',
    );
  }
  const existingDescription = await readPrestaShopProductDescription(
    connection,
    product.id,
    fetch,
  );
  const newDescription = `ProductSync kontrolleret live-test ${new Date().toISOString()}`;
  if (existingDescription === newDescription) {
    throw new Error(
      'Den nye testbeskrivelse skal være forskellig fra før-værdien.',
    );
  }

  const destination = { productId: product.id, variantId: null };
  const comparison = compareField({
    field: 'description',
    existingValue: existingDescription,
    supplierValue: newDescription,
    matchAssurance: 'safe',
  });
  const decision = recordConflictDecision(
    comparison,
    {
      action: 'use-supplier',
      note: 'Eksplicit godkendt kontrolleret live-diagnose.',
    },
    {
      decisionId: `description-live-decision-${suffix}`,
      importRunId,
      candidateKey: `prestashop:${product.id}`,
      sourceVariantIndex: 0,
      destination,
      actorUserId: 'local-live-check',
      decidedAt: new Date().toISOString(),
    },
  );
  const plan = buildChangePlan({
    planId,
    importRunId,
    createdAt: new Date().toISOString(),
    comparisons: [
      {
        candidateKey: `prestashop:${product.id}`,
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
    {
      confirmed: true,
      note: 'Eksplicit godkendt kontrolleret live-diagnose.',
    },
    {
      approvalId,
      actorUserId: 'local-live-check',
      approvedAt: new Date().toISOString(),
    },
  );
  await saveApprovedChangePlan(database, plan, approval);
  await createPreparedSyncRun(database, planId, {
    runId,
    initiatedByUserId: 'local-live-check',
    preparedAt: new Date().toISOString(),
    retryOfRunId: null,
  });
  const progress = await executeStoredDescriptionRun({
    database,
    connection,
    runId,
    actorUserId: 'local-live-check',
  });
  if (
    progress.status !== 'completed' ||
    progress.summary.succeededActions !== 1
  ) {
    throw new Error(
      `Live-kontrollen sluttede uventet med status "${progress.status}".`,
    );
  }
  console.log(
    `Kørsel ${runId}: beskrivelsen på det inaktive testprodukt ${product.id} blev opdateret og verificeret; auditposter er bevaret i ProductSync-databasen.`,
  );
} finally {
  await database.destroy();
}

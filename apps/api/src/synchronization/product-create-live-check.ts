import { loadPrestaShopCreationSpikeEnvironment } from '../adapters/prestashop/config.js';
import { findUserByEmail } from '../auth/user-repository.js';
import { loadEnvironment } from '../config/env.js';
import { saveApprovedChangePlan } from '../db/change-plan-repository.js';
import { createDatabase } from '../db/database.js';
import { createPreparedSyncRun } from '../db/sync-run-repository.js';
import { approveChangePlan } from '../planning/change-plan-approval.js';
import { buildChangePlan } from '../planning/change-plan.js';
import { executeStoredProductCreateRun } from './product-create-run-orchestrator.js';

function readArgument(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
}

if (!process.argv.includes('--confirm-live-product-create')) {
  throw new Error(
    'Live-produktoprettelse er ikke bekræftet. Tilføj --confirm-live-product-create for at fortsætte.',
  );
}
const email = readArgument('--email');
if (!email) {
  throw new Error('Angiv administratorens e-mail med --email <e-mailadresse>.');
}

const environment = loadEnvironment();
const prestaShopEnvironment = loadPrestaShopCreationSpikeEnvironment();
const database = createDatabase(environment);
const suffix = `${Date.now()}`;
const reference = `PRODUCTSYNC-LIVE-${suffix}`;
const planId = `product-create-live-plan-${suffix}`;
const approvalId = `product-create-live-approval-${suffix}`;
const runId = `product-create-live-run-${suffix}`;

try {
  const administrator = await findUserByEmail(database, email);
  if (
    !administrator ||
    !administrator.active ||
    administrator.role !== 'admin'
  ) {
    throw new Error(
      'Live-kontrollen kræver en aktiv administrator i ProductSync.',
    );
  }

  const plan = buildChangePlan({
    planId,
    importRunId: `product-create-live-import-${suffix}`,
    createdAt: new Date().toISOString(),
    comparisons: [],
    decisions: [],
    creations: [
      {
        candidateKey: `group:${reference}`,
        sourceVariantIndexes: [0, 1],
        variants: [
          {
            sourceVariantIndex: 0,
            supplierSku: `${reference}-BLUE`,
            ean: null,
            name: 'ProductSync live test, blue',
            attributes: [
              { name: 'Color', value: 'Blue' },
              { name: 'Size', value: 'M' },
            ],
            weightGrams: 780,
          },
          {
            sourceVariantIndex: 1,
            supplierSku: `${reference}-RED`,
            ean: null,
            name: 'ProductSync live test, red',
            attributes: [
              { name: 'Color', value: 'Red' },
              { name: 'Size', value: 'L' },
            ],
            weightGrams: 0,
          },
        ],
        plan: {
          languageId: prestaShopEnvironment.PRESTASHOP_LANGUAGE_ID,
          shopId: prestaShopEnvironment.PRESTASHOP_TEST_SHOP_ID,
          categoryId: prestaShopEnvironment.PRESTASHOP_TEST_CATEGORY_ID,
          taxRulesGroupId:
            prestaShopEnvironment.PRESTASHOP_TEST_TAX_RULES_GROUP_ID,
          productType: 'combinations',
          reference,
          name: 'ProductSync live test',
          linkRewrite: `productsync-live-${suffix}`,
        },
      },
    ],
  });
  const approval = approveChangePlan(
    plan,
    {
      confirmed: true,
      note: 'Eksplicit bekræftet live-test af restriktiv produktoprettelse.',
    },
    {
      approvalId,
      actorUserId: administrator.id,
      approvedAt: new Date().toISOString(),
    },
  );
  await saveApprovedChangePlan(database, plan, approval);
  await createPreparedSyncRun(database, planId, {
    runId,
    initiatedByUserId: administrator.id,
    preparedAt: new Date().toISOString(),
    retryOfRunId: null,
  });

  const progress = await executeStoredProductCreateRun({
    database,
    connection: {
      baseUrl: prestaShopEnvironment.PRESTASHOP_BASE_URL,
      apiKey: prestaShopEnvironment.PRESTASHOP_WRITE_API_KEY,
      languageId: prestaShopEnvironment.PRESTASHOP_LANGUAGE_ID,
    },
    weightUnit: prestaShopEnvironment.PRESTASHOP_WEIGHT_UNIT,
    runId,
    actorUserId: administrator.id,
  });
  if (
    progress.status !== 'completed' ||
    progress.summary.succeededActions !== 1
  ) {
    throw new Error(
      `Live-kontrollen blev registreret med status "${progress.status}". Se auditsporet for den klassificerede årsag.`,
    );
  }
  console.log(
    `Kørsel ${runId}: produkt ${reference} med to kombinationer blev oprettet og verificeret som inaktiv, skjult og ikke-bestilbar testkladde. Auditposter er bevaret i ProductSync-databasen.`,
  );
} finally {
  await database.destroy();
}

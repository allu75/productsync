import type { ProductCreateOperations } from '../adapters/prestashop/product-create-executor.js';
import { loadEnvironment } from '../config/env.js';
import { approveChangePlan } from '../planning/change-plan-approval.js';
import { buildChangePlan } from '../planning/change-plan.js';
import { executeStoredProductCreateRun } from '../synchronization/product-create-run-orchestrator.js';
import { saveApprovedChangePlan } from './change-plan-repository.js';
import { createDatabase } from './database.js';
import { createPreparedSyncRun } from './sync-run-repository.js';

const database = createDatabase(loadEnvironment());
const suffix = `${Date.now()}`;
const planId = `product-create-run-check-plan-${suffix}`;
const approvalId = `product-create-run-check-approval-${suffix}`;
const runId = `product-create-run-check-${suffix}`;
const employeeUserId = `product-create-run-check-employee-${suffix}`;
const administratorUserId = `product-create-run-check-admin-${suffix}`;

const plan = buildChangePlan({
  planId,
  importRunId: `product-create-run-check-import-${suffix}`,
  createdAt: new Date().toISOString(),
  comparisons: [],
  decisions: [],
  creations: [
    {
      candidateKey: 'group:SIMULATED-CREATE',
      sourceVariantIndexes: [0, 1],
      variants: [
        {
          sourceVariantIndex: 0,
          supplierSku: 'SIMULATED-BLUE',
          ean: '5700000000001',
          name: 'Simulated product, blue',
          attributes: [
            { name: 'Color', value: 'Blue' },
            { name: 'Size', value: 'M' },
          ],
          weightGrams: 780,
        },
        {
          sourceVariantIndex: 1,
          supplierSku: 'SIMULATED-RED',
          ean: null,
          name: 'Simulated product, red',
          attributes: [
            { name: 'Color', value: 'Red' },
            { name: 'Size', value: 'L' },
          ],
          weightGrams: 0,
        },
      ],
      plan: {
        languageId: 1,
        shopId: 1,
        categoryId: 2,
        taxRulesGroupId: 0,
        productType: 'combinations',
        reference: 'SIMULATED-CREATE',
        name: 'Simulated product, blue',
        linkRewrite: 'simulated-product-blue',
      },
    },
  ],
});
const approval = approveChangePlan(
  plan,
  { confirmed: true, note: 'Simuleret produktoprettelseskontrol.' },
  {
    approvalId,
    actorUserId: employeeUserId,
    approvedAt: new Date().toISOString(),
  },
);

let simulatedProductCreated = false;
let simulatedCombinationCount = 0;
const simulatedVariants: Array<{
  id: number;
  productId: number;
  reference: string;
  ean13: string | null;
  priceImpact: string;
  weightImpact: string;
  quantity: null;
  imageIds: never[];
  options: Array<{
    groupId: number;
    groupName: string;
    valueId: number;
    valueName: string;
  }>;
}> = [];
const operations: ProductCreateOperations = {
  requireWriteVersion: async () => undefined,
  findProduct: async () =>
    simulatedProductCreated
      ? {
          id: 9001,
          reference: 'SIMULATED-CREATE',
          active: false,
          price: '0.000000',
          defaultCategoryId: 2,
          defaultShopId: 1,
          taxRulesGroupId: 0,
          state: true,
          productType: 'combinations',
          visibility: 'none',
          availableForOrder: false,
          showPrice: false,
          name: 'Simulated product, blue',
          linkRewrite: 'simulated-product-blue',
        }
      : null,
  resolveVariants: async (variants) =>
    variants.map((variant, index) => ({
      ...variant,
      optionValueIds: index === 0 ? [10, 20] : [11, 21],
    })),
  createProduct: async () => {
    simulatedProductCreated = true;
  },
  createCombination: async ({ productId, variant }) => {
    simulatedCombinationCount += 1;
    simulatedVariants.push({
      id: 9100 + simulatedCombinationCount,
      productId,
      reference: variant.supplierSku,
      ean13: variant.ean,
      priceImpact: '0.000000',
      weightImpact: '0.000000',
      quantity: null,
      imageIds: [],
      options: variant.optionValueIds.map((valueId) => ({
        groupId: valueId < 20 ? 1 : 2,
        groupName: valueId < 20 ? 'Color' : 'Size',
        valueId,
        valueName: String(valueId),
      })),
    });
  },
  listVariants: async () => structuredClone(simulatedVariants),
};
const baseTime = Date.now() + 1_000;
const times = [0, 1, 2, 3].map((offset) =>
  new Date(baseTime + offset * 1_000).toISOString(),
);

try {
  await saveApprovedChangePlan(database, plan, approval);
  await createPreparedSyncRun(database, planId, {
    runId,
    initiatedByUserId: employeeUserId,
    preparedAt: new Date().toISOString(),
    retryOfRunId: null,
  });
  const progress = await executeStoredProductCreateRun({
    database,
    connection: {
      baseUrl: 'http://simulated-prestashop.local',
      apiKey: 'S'.repeat(32),
      languageId: 1,
    },
    weightUnit: 'kg',
    runId,
    actorUserId: administratorUserId,
    operations,
    now: () => times.shift()!,
  });
  const [storedRun, storedAction] = await Promise.all([
    database
      .selectFrom('sync_runs')
      .select(['status', 'initiated_by_user_id', 'started_by_user_id'])
      .where('id', '=', runId)
      .executeTakeFirst(),
    database
      .selectFrom('sync_run_actions')
      .select(['status', 'error_code', 'error_message'])
      .where('run_id', '=', runId)
      .executeTakeFirst(),
  ]);
  if (
    progress.status !== 'completed' ||
    progress.summary.succeededActions !== 1 ||
    storedRun?.status !== 'completed' ||
    storedRun.initiated_by_user_id !== employeeUserId ||
    storedRun.started_by_user_id !== administratorUserId ||
    storedAction?.status !== 'succeeded' ||
    storedAction.error_code !== null ||
    storedAction.error_message !== null ||
    !simulatedProductCreated ||
    simulatedCombinationCount !== 2
  ) {
    throw new Error(
      'Produktoprettelseskontrollen gav et uventet slutresultat.',
    );
  }
  console.log(
    `Kørsel ${runId}: medarbejderens plan, administratorens start, simuleret produkt med to kombinationer og slutstatus "completed" blev verificeret ende-til-ende. Ingen live PrestaShop-skrivning blev udført.`,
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

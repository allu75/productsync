import { loadPrestaShopCreationSpikeEnvironment } from '../adapters/prestashop/config.js';
import { findUserByEmail } from '../auth/user-repository.js';
import { loadEnvironment } from '../config/env.js';
import { createDatabase } from '../db/database.js';
import { createPreparedSyncRun } from '../db/sync-run-repository.js';
import { executeStoredProductCreateRun } from './product-create-run-orchestrator.js';

function readArgument(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
}

if (!process.argv.includes('--confirm-live-product-create-resume')) {
  throw new Error(
    'Genoptagelse af live-produktoprettelse er ikke bekræftet. Tilføj --confirm-live-product-create-resume for at fortsætte.',
  );
}
const email = readArgument('--email');
const originalRunId = readArgument('--run-id');
if (!email || !originalRunId) {
  throw new Error(
    'Angiv administratorens e-mail og den fejlede kørsel med --email <e-mailadresse> --run-id <kørsel>.',
  );
}

const environment = loadEnvironment();
const prestaShopEnvironment = loadPrestaShopCreationSpikeEnvironment();
const database = createDatabase(environment);

try {
  const [administrator, originalRun, originalActions] = await Promise.all([
    findUserByEmail(database, email),
    database
      .selectFrom('sync_runs')
      .selectAll()
      .where('id', '=', originalRunId)
      .executeTakeFirst(),
    database
      .selectFrom('sync_run_actions')
      .selectAll()
      .where('run_id', '=', originalRunId)
      .execute(),
  ]);
  if (
    !administrator ||
    !administrator.active ||
    administrator.role !== 'admin'
  ) {
    throw new Error(
      'Genoptagelsen kræver en aktiv administrator i ProductSync.',
    );
  }
  if (
    !originalRun ||
    originalRun.status !== 'failed' ||
    originalRun.started_by_user_id !== administrator.id ||
    originalActions.length !== 1 ||
    originalActions[0]?.action_type !== 'product-create' ||
    originalActions[0].status !== 'failed'
  ) {
    throw new Error(
      'Den angivne kørsel er ikke en fejlet produktoprettelse startet af administratoren.',
    );
  }

  const suffix = `${Date.now()}`;
  const retryRunId = `product-create-live-resume-${suffix}`;
  await createPreparedSyncRun(database, originalRun.plan_id, {
    runId: retryRunId,
    initiatedByUserId: administrator.id,
    preparedAt: new Date().toISOString(),
    retryOfRunId: originalRunId,
  });
  const progress = await executeStoredProductCreateRun({
    database,
    connection: {
      baseUrl: prestaShopEnvironment.PRESTASHOP_BASE_URL,
      apiKey: prestaShopEnvironment.PRESTASHOP_WRITE_API_KEY,
      languageId: prestaShopEnvironment.PRESTASHOP_LANGUAGE_ID,
    },
    weightUnit: prestaShopEnvironment.PRESTASHOP_WEIGHT_UNIT,
    runId: retryRunId,
    actorUserId: administrator.id,
  });
  if (
    progress.status !== 'completed' ||
    progress.summary.succeededActions !== 1
  ) {
    throw new Error(
      `Genoptagelsen blev registreret med status "${progress.status}". Se auditsporet før et nyt forsøg.`,
    );
  }
  console.log(
    `Kørsel ${retryRunId}: den eksisterende restriktive produktkladde blev genoptaget og verificeret med begge kombinationer. Retry-forbindelsen til ${originalRunId} er bevaret i auditsporet.`,
  );
} finally {
  await database.destroy();
}

import { findUserByEmail } from '../auth/user-repository.js';
import { loadEnvironment } from '../config/env.js';
import { parseStoredJson } from '../db/change-plan-repository.js';
import { createDatabase } from '../db/database.js';

function readArgument(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
}

const email = readArgument('--email');
if (!email) {
  throw new Error('Angiv administratorens e-mail med --email <e-mailadresse>.');
}

const database = createDatabase(loadEnvironment());
try {
  const administrator = await findUserByEmail(database, email);
  if (!administrator) {
    throw new Error('Administratorkontoen blev ikke fundet.');
  }
  const latest = await database
    .selectFrom('sync_runs')
    .innerJoin('sync_run_actions', 'sync_run_actions.run_id', 'sync_runs.id')
    .select([
      'sync_runs.id as run_id',
      'sync_runs.status as run_status',
      'sync_runs.prepared_at',
      'sync_runs.started_at',
      'sync_runs.completed_at',
      'sync_run_actions.status as action_status',
      'sync_run_actions.error_code',
      'sync_run_actions.error_message',
      'sync_run_actions.action_json',
    ])
    .where('sync_runs.started_by_user_id', '=', administrator.id)
    .where('sync_run_actions.action_type', '=', 'product-create')
    .orderBy('sync_runs.prepared_at', 'desc')
    .executeTakeFirst();
  if (!latest) {
    throw new Error('Der blev ikke fundet en produktoprettelseskørsel.');
  }
  const snapshot = parseStoredJson(latest.action_json) as {
    plan?: { reference?: unknown };
  };
  console.log(`Kørsel: ${latest.run_id}`);
  console.log(
    `Produktreference: ${String(snapshot.plan?.reference ?? 'ukendt')}`,
  );
  console.log(`Kørselsstatus: ${latest.run_status}`);
  console.log(`Handlingsstatus: ${latest.action_status}`);
  console.log(`Fejlkode: ${latest.error_code ?? 'ingen'}`);
  console.log(`Fejlbesked: ${latest.error_message ?? 'ingen'}`);
  console.log(
    'Kontrollen var skrivefri og har ikke genstartet eller ændret kørslen.',
  );
} finally {
  await database.destroy();
}

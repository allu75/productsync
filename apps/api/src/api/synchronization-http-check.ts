import { loadEnvironment } from '../config/env.js';
import { createDatabase } from '../db/database.js';
import { SESSION_COOKIE_NAME } from '../auth/session-token.js';
import { readHiddenLine } from '../auth/hidden-input.js';

function readArgument(name: string): string | null {
  const index = process.argv.indexOf(name);
  const value = index === -1 ? undefined : process.argv[index + 1];
  return value?.trim() || null;
}

function sessionCookie(response: Response): string {
  const header = response.headers.get('set-cookie');
  const match = header?.match(new RegExp(`${SESSION_COOKIE_NAME}=([^;]+)`));
  if (!match?.[1]) throw new Error('Login returnerede ingen sessionscookie.');
  return `${SESSION_COOKIE_NAME}=${match[1]}`;
}

const actorEmail = readArgument('--actor-email');
if (!actorEmail) {
  throw new Error('Angiv administratorens e-mail med --actor-email.');
}

const environment = loadEnvironment();
const database = createDatabase(environment);
const baseUrl = `http://127.0.0.1:${environment.PORT}`;

try {
  const password = await readHiddenLine('Adgangskode: ');
  const login = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: actorEmail, password }),
  });
  if (login.status !== 200) throw new Error('Administratorlogin mislykkedes.');
  const cookie = sessionCookie(login);

  const [planRow, runRow] = await Promise.all([
    database
      .selectFrom('change_plans')
      .select('id')
      .orderBy('created_at', 'desc')
      .executeTakeFirst(),
    database
      .selectFrom('sync_runs')
      .select('id')
      .orderBy('prepared_at', 'desc')
      .executeTakeFirst(),
  ]);
  if (!planRow || !runRow) {
    throw new Error('Databasen mangler en gemt plan eller kørsel til kontrollen.');
  }

  const unauthenticated = await fetch(
    `${baseUrl}/api/change-plans/${encodeURIComponent(planRow.id)}`,
  );
  if (unauthenticated.status !== 401) {
    throw new Error('Planendpointet afviste ikke en request uden session.');
  }

  const [planResponse, runResponse] = await Promise.all([
    fetch(`${baseUrl}/api/change-plans/${encodeURIComponent(planRow.id)}`, {
      headers: { Cookie: cookie },
    }),
    fetch(`${baseUrl}/api/sync-runs/${encodeURIComponent(runRow.id)}`, {
      headers: { Cookie: cookie },
    }),
  ]);
  if (planResponse.status !== 200 || runResponse.status !== 200) {
    throw new Error('Den autentificerede læsekontrol mislykkedes.');
  }
  const planBody = (await planResponse.json()) as { plan?: { planId?: string } };
  const runBody = (await runResponse.json()) as { run?: { runId?: string } };
  if (planBody.plan?.planId !== planRow.id || runBody.run?.runId !== runRow.id) {
    throw new Error('API-svarene matchede ikke de gemte objekter.');
  }

  await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Cookie: cookie },
  });
  console.log(
    'Synkroniserings-HTTP: sessionsbeskyttet læsning af plan og kørselsstatus blev verificeret uden PrestaShop-skrivning.',
  );
} finally {
  await database.destroy();
}

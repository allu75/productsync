import { readHiddenLine } from '../auth/hidden-input.js';
import { SESSION_COOKIE_NAME } from '../auth/session-token.js';
import { loadEnvironment } from '../config/env.js';
import { createDatabase } from '../db/database.js';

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
  throw new Error('Angiv brugerens e-mail med --actor-email.');
}

const environment = loadEnvironment();
const database = createDatabase(environment);
const baseUrl = `http://127.0.0.1:${environment.PORT}`;
let profileId: string | null = null;

const document = {
  name: `HTTP-kontrol ${Date.now()}`,
  source: { format: 'csv', delimiter: 'semicolon' },
  groupingSourceField: 'parent_code',
  mappings: [
    {
      sourceField: 'parent_code',
      target: { kind: 'field', field: 'group.externalGroupReference' },
      transformations: [{ kind: 'trim' }],
    },
    {
      sourceField: 'item_code',
      target: { kind: 'field', field: 'variant.supplierSku' },
      transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
    },
  ],
};

try {
  const unauthenticated = await fetch(
    `${baseUrl}/api/supplier-mapping-profiles`,
  );
  if (unauthenticated.status !== 401) {
    throw new Error('Profilendpointet afviste ikke en request uden session.');
  }

  const password = await readHiddenLine('Adgangskode: ');
  const login = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: actorEmail, password }),
  });
  if (login.status !== 200) throw new Error('Login mislykkedes.');
  const cookie = sessionCookie(login);

  const createResponse = await fetch(
    `${baseUrl}/api/supplier-mapping-profiles`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify(document),
    },
  );
  const created = (await createResponse.json()) as {
    profile?: { profile?: { profileId?: unknown }; version?: unknown };
  };
  if (
    createResponse.status !== 201 ||
    typeof created.profile?.profile?.profileId !== 'string' ||
    created.profile.version !== 1
  ) {
    throw new Error(`Profiloprettelsen returnerede HTTP ${createResponse.status}.`);
  }
  profileId = created.profile.profile.profileId;

  const [listResponse, detailResponse] = await Promise.all([
    fetch(`${baseUrl}/api/supplier-mapping-profiles`, {
      headers: { Cookie: cookie },
    }),
    fetch(
      `${baseUrl}/api/supplier-mapping-profiles/${encodeURIComponent(profileId)}`,
      { headers: { Cookie: cookie } },
    ),
  ]);
  if (listResponse.status !== 200 || detailResponse.status !== 200) {
    throw new Error('Den autentificerede profillæsning mislykkedes.');
  }

  const updateResponse = await fetch(
    `${baseUrl}/api/supplier-mapping-profiles/${encodeURIComponent(profileId)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        ...document,
        name: `${document.name} opdateret`,
        expectedVersion: 1,
      }),
    },
  );
  const updated = (await updateResponse.json()) as {
    profile?: { version?: unknown };
  };
  if (updateResponse.status !== 200 || updated.profile?.version !== 2) {
    throw new Error(`Profilopdateringen returnerede HTTP ${updateResponse.status}.`);
  }

  await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Cookie: cookie },
  });
  console.log(
    `Leverandørprofil-HTTP ${profileId}: sessionsbeskyttet oprettelse, læsning og opdatering til version 2 blev verificeret uden import eller PrestaShop-skrivning.`,
  );
} finally {
  if (profileId !== null) {
    await database
      .deleteFrom('supplier_mapping_profile_events')
      .where('profile_id', '=', profileId)
      .execute();
    await database
      .deleteFrom('supplier_mapping_profiles')
      .where('id', '=', profileId)
      .execute();
  }
  await database.destroy();
}

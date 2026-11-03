import { randomBytes } from 'node:crypto';
import { loadEnvironment } from '../config/env.js';
import { createDatabase } from '../db/database.js';
import { normalizeEmailAddress } from './credentials.js';
import { readHiddenLine } from './hidden-input.js';

function readArgument(arguments_: string[], name: string): string | undefined {
  const index = arguments_.indexOf(name);
  return index === -1 ? undefined : arguments_[index + 1];
}

async function login(
  baseUrl: string,
  email: string,
  password: string,
): Promise<string> {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const cookie = response.headers.get('set-cookie')?.split(';', 1)[0];
  if (response.status !== 200 || !cookie?.startsWith('productsync_session=')) {
    throw new Error(`Login-ruten returnerede HTTP ${response.status}.`);
  }
  return cookie;
}

const arguments_ = process.argv.slice(2);
const actorEmailInput = readArgument(arguments_, '--actor-email');
if (!actorEmailInput) {
  throw new Error(
    'Angiv administratorens e-mail med --actor-email <e-mailadresse>.',
  );
}
const actorEmail = normalizeEmailAddress(actorEmailInput);
const baseUrl =
  readArgument(arguments_, '--base-url') ?? 'http://127.0.0.1:3000';
const actorPassword = await readHiddenLine('Administratorens adgangskode: ');
const suffix = `${Date.now()}`;
const targetEmail = `user-http-check-${suffix}@productsync.test`;
const targetPassword = randomBytes(24).toString('base64url');
const database = createDatabase(loadEnvironment());
let targetUserId: string | null = null;

try {
  const adminCookie = await login(baseUrl, actorEmail, actorPassword);
  const createResponse = await fetch(`${baseUrl}/api/admin/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: adminCookie,
    },
    body: JSON.stringify({
      email: targetEmail,
      password: targetPassword,
      role: 'operator',
    }),
  });
  if (createResponse.status !== 201) {
    throw new Error(
      `Brugeroprettelsesruten returnerede HTTP ${createResponse.status}.`,
    );
  }
  const created = (await createResponse.json()) as {
    user?: { userId?: unknown; email?: unknown; active?: unknown };
  };
  if (
    typeof created.user?.userId !== 'string' ||
    created.user.email !== targetEmail ||
    created.user.active !== true
  ) {
    throw new Error('Brugeroprettelsesruten returnerede et uventet svar.');
  }
  targetUserId = created.user.userId;

  const operatorCookie = await login(baseUrl, targetEmail, targetPassword);
  const listResponse = await fetch(`${baseUrl}/api/admin/users`, {
    headers: { Cookie: adminCookie },
  });
  const list = (await listResponse.json()) as {
    users?: Array<{ userId?: unknown }>;
  };
  if (
    listResponse.status !== 200 ||
    !list.users?.some((user) => user.userId === targetUserId)
  ) {
    throw new Error('Brugerlisten indeholdt ikke testmedarbejderen.');
  }

  const operatorListResponse = await fetch(`${baseUrl}/api/admin/users`, {
    headers: { Cookie: operatorCookie },
  });
  if (operatorListResponse.status !== 403) {
    throw new Error('Medarbejderen blev ikke afvist med HTTP 403.');
  }

  const deactivateResponse = await fetch(
    `${baseUrl}/api/admin/users/${targetUserId}/status`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
      },
      body: JSON.stringify({ active: false }),
    },
  );
  if (deactivateResponse.status !== 200) {
    throw new Error(
      `Deaktiveringsruten returnerede HTTP ${deactivateResponse.status}.`,
    );
  }

  const revokedResponse = await fetch(`${baseUrl}/api/auth/session`, {
    headers: { Cookie: operatorCookie },
  });
  if (revokedResponse.status !== 401) {
    throw new Error(
      'Medarbejderens session blev ikke afvist efter deaktivering.',
    );
  }

  console.log(
    'HTTP-brugeradministration: oprettelse, listevisning, rollebeskyttelse, deaktivering og sessionstilbagekaldelse blev verificeret.',
  );
} finally {
  if (targetUserId !== null) {
    await database
      .deleteFrom('user_admin_events')
      .where('target_user_id', '=', targetUserId)
      .execute();
    await database
      .deleteFrom('user_sessions')
      .where('user_id', '=', targetUserId)
      .execute();
    await database.deleteFrom('users').where('id', '=', targetUserId).execute();
  }
  await database.destroy();
}

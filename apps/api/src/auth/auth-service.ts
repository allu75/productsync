import type { Kysely } from 'kysely';
import type { DB } from '../db/generated.js';
import { normalizeEmailAddress, verifyPassword } from './credentials.js';
import {
  authenticateSessionToken,
  revokeSession,
  saveNewSession,
} from './session-repository.js';
import { findUserByEmail } from './user-repository.js';

const DUMMY_PASSWORD_HASH =
  'scrypt$16384$8$1$cHJvZHVjdHN5bmMtdGVzdA$0559JH8_bMIwNctCij07QsrwftXqLnusBg25k8eqlQkdRgDj_h5_32t_pkx6AP7ySEporTWrQHnT1P7hqYTHYw';

export type AuthenticatedUser = {
  userId: string;
  email: string;
  role: 'admin' | 'operator';
};

export type LoginResult = {
  user: AuthenticatedUser;
  token: string;
};

export class InvalidCredentialsError extends Error {
  readonly code = 'INVALID_CREDENTIALS';

  constructor() {
    super('E-mail eller adgangskode er forkert.');
    this.name = 'InvalidCredentialsError';
  }
}

export async function loginWithPassword(
  database: Kysely<DB>,
  emailInput: string,
  password: string,
): Promise<LoginResult> {
  const email = normalizeEmailAddress(emailInput);
  const user = await findUserByEmail(database, email);
  const passwordMatches = await verifyPassword(
    password,
    user?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );

  if (!user || !user.active || !passwordMatches) {
    throw new InvalidCredentialsError();
  }

  const created = await saveNewSession(database, user.id);
  return {
    user: { userId: user.id, email: user.email, role: user.role },
    token: created.token,
  };
}

export async function authenticateToken(
  database: Kysely<DB>,
  token: string,
): Promise<AuthenticatedUser | null> {
  const authenticated = await authenticateSessionToken(database, token);
  if (!authenticated) return null;
  return {
    userId: authenticated.user.id,
    email: authenticated.user.email,
    role: authenticated.user.role,
  };
}

export async function logoutSession(
  database: Kysely<DB>,
  token: string,
): Promise<void> {
  await revokeSession(database, token);
}

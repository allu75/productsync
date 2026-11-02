import { loadEnvironment } from '../config/env.js';
import { createDatabase } from '../db/database.js';
import {
  authenticateToken,
  loginWithPassword,
  logoutSession,
} from './auth-service.js';
import { normalizeEmailAddress } from './credentials.js';
import { readHiddenLine } from './hidden-input.js';

function readEmailArgument(arguments_: string[]): string {
  const emailIndex = arguments_.indexOf('--email');
  const email = emailIndex === -1 ? undefined : arguments_[emailIndex + 1];
  if (!email) {
    throw new Error('Angiv brugerens e-mail med --email <e-mailadresse>.');
  }
  return normalizeEmailAddress(email);
}

const email = readEmailArgument(process.argv.slice(2));
const password = await readHiddenLine('Adgangskode: ');
const database = createDatabase(loadEnvironment());
let token: string | null = null;

try {
  const login = await loginWithPassword(database, email, password);
  token = login.token;
  const authenticated = await authenticateToken(database, token);
  if (authenticated?.userId !== login.user.userId) {
    throw new Error('Login-sessionen kunne ikke genvalideres.');
  }

  await logoutSession(database, token);
  if ((await authenticateToken(database, token)) !== null) {
    throw new Error('Logout tilbagekaldte ikke login-sessionen.');
  }
  token = null;
  console.log(
    `Login for ${login.user.email}: credentials, session og logout blev verificeret uden at vise sessionstokenet.`,
  );
} finally {
  if (token !== null) await logoutSession(database, token);
  await database.destroy();
}

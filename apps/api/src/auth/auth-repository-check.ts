import { loadEnvironment } from '../config/env.js';
import { createDatabase } from '../db/database.js';
import { normalizeEmailAddress } from './credentials.js';
import {
  authenticateSessionToken,
  revokeSession,
  saveNewSession,
} from './session-repository.js';
import { findUserByEmail } from './user-repository.js';

function readEmailArgument(arguments_: string[]): string {
  const emailIndex = arguments_.indexOf('--email');
  const email = emailIndex === -1 ? undefined : arguments_[emailIndex + 1];
  if (!email) {
    throw new Error('Angiv brugerens e-mail med --email <e-mailadresse>.');
  }
  return normalizeEmailAddress(email);
}

const database = createDatabase(loadEnvironment());
let sessionId: string | null = null;

try {
  const email = readEmailArgument(process.argv.slice(2));
  const user = await findUserByEmail(database, email);
  if (!user || !user.active || user.role !== 'admin') {
    throw new Error('Den aktive administratorkonto blev ikke fundet.');
  }

  const created = await saveNewSession(database, user.id);
  sessionId = created.session.id;

  const authenticated = await authenticateSessionToken(database, created.token);
  if (authenticated?.user.id !== user.id) {
    throw new Error('Den midlertidige session kunne ikke valideres.');
  }

  if (!(await revokeSession(database, created.token))) {
    throw new Error('Den midlertidige session kunne ikke tilbagekaldes.');
  }
  if ((await authenticateSessionToken(database, created.token)) !== null) {
    throw new Error('Den tilbagekaldte session blev fejlagtigt accepteret.');
  }

  console.log(
    `Administrator ${user.email}: session blev oprettet, valideret og tilbagekaldt uden at vise tokenet.`,
  );
} finally {
  if (sessionId !== null) {
    await database
      .deleteFrom('user_sessions')
      .where('id', '=', sessionId)
      .execute();
  }
  await database.destroy();
}

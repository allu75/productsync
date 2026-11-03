import { randomBytes } from 'node:crypto';
import { loadEnvironment } from '../config/env.js';
import { createDatabase } from '../db/database.js';
import { normalizeEmailAddress } from './credentials.js';
import {
  authenticateSessionToken,
  saveNewSession,
} from './session-repository.js';
import {
  createManagedUser,
  deactivateManagedUser,
} from './user-administration.js';
import { findUserByEmail } from './user-repository.js';

function readEmailArgument(arguments_: string[]): string {
  const emailIndex = arguments_.indexOf('--actor-email');
  const email = emailIndex === -1 ? undefined : arguments_[emailIndex + 1];
  if (!email) {
    throw new Error(
      'Angiv administratorens e-mail med --actor-email <e-mailadresse>.',
    );
  }
  return normalizeEmailAddress(email);
}

const database = createDatabase(loadEnvironment());
const suffix = `${Date.now()}`;
const targetUserId = `user-admin-check-user-${suffix}`;
const createEventId = `user-admin-check-created-${suffix}`;
const deactivateEventId = `user-admin-check-deactivated-${suffix}`;
const targetEmail = `user-admin-check-${suffix}@productsync.test`;

try {
  const actorEmail = readEmailArgument(process.argv.slice(2));
  const actorUser = await findUserByEmail(database, actorEmail);
  if (!actorUser || !actorUser.active || actorUser.role !== 'admin') {
    throw new Error('Den aktive administrator blev ikke fundet.');
  }
  const actor = {
    userId: actorUser.id,
    email: actorUser.email,
    role: actorUser.role,
  } as const;

  const created = await createManagedUser(
    database,
    actor,
    {
      email: targetEmail,
      password: randomBytes(24).toString('base64url'),
      role: 'operator',
    },
    { userId: targetUserId, eventId: createEventId },
  );
  const session = await saveNewSession(database, created.userId);
  if (!(await authenticateSessionToken(database, session.token))) {
    throw new Error('Testbrugerens session kunne ikke valideres.');
  }

  const deactivated = await deactivateManagedUser(
    database,
    actor,
    targetUserId,
    { eventId: deactivateEventId },
  );
  if (deactivated.active) {
    throw new Error('Testbrugeren blev ikke deaktiveret.');
  }
  if (await authenticateSessionToken(database, session.token)) {
    throw new Error('Testbrugerens session blev ikke tilbagekaldt.');
  }

  const events = await database
    .selectFrom('user_admin_events')
    .select(['event_type', 'actor_user_id', 'target_user_id', 'result'])
    .where('target_user_id', '=', targetUserId)
    .orderBy('occurred_at', 'asc')
    .execute();
  if (
    events.length !== 2 ||
    events[0]?.event_type !== 'user-created' ||
    events[1]?.event_type !== 'user-deactivated' ||
    events.some(
      (event) =>
        event.actor_user_id !== actor.userId ||
        event.target_user_id !== targetUserId ||
        event.result !== 'succeeded',
    )
  ) {
    throw new Error('Brugeradministrationens auditspor var uventet.');
  }

  console.log(
    'Midlertidig medarbejder: oprettelse, session, deaktivering, sessionstilbagekaldelse og to auditposter blev verificeret.',
  );
} finally {
  await database
    .deleteFrom('user_admin_events')
    .where('target_user_id', '=', targetUserId)
    .execute();
  await database
    .deleteFrom('user_sessions')
    .where('user_id', '=', targetUserId)
    .execute();
  await database.deleteFrom('users').where('id', '=', targetUserId).execute();
  await database.destroy();
}

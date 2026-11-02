import { loadEnvironment } from '../config/env.js';
import { createDatabase } from '../db/database.js';
import { bootstrapFirstAdministrator } from './bootstrap-admin.js';
import { normalizeEmailAddress } from './credentials.js';
import { readHiddenLine } from './hidden-input.js';

function readEmailArgument(arguments_: string[]): string {
  const emailIndex = arguments_.indexOf('--email');
  const email = emailIndex === -1 ? undefined : arguments_[emailIndex + 1];
  if (!email) {
    throw new Error(
      'Angiv administratorens e-mail med --email <e-mailadresse>.',
    );
  }
  return normalizeEmailAddress(email);
}

const email = readEmailArgument(process.argv.slice(2));
const password = await readHiddenLine('Adgangskode (mindst 12 tegn): ');
const confirmation = await readHiddenLine('Gentag adgangskoden: ');
if (password !== confirmation) {
  throw new Error('De to adgangskoder var ikke ens.');
}

const database = createDatabase(loadEnvironment());
try {
  const administrator = await bootstrapFirstAdministrator(database, {
    email,
    password,
  });
  console.log(
    `Administrator ${administrator.email} blev oprettet med id ${administrator.id}.`,
  );
} finally {
  await database.destroy();
}

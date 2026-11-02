import { stdin, stdout } from 'node:process';
import { loadEnvironment } from '../config/env.js';
import { createDatabase } from '../db/database.js';
import { bootstrapFirstAdministrator } from './bootstrap-admin.js';
import { normalizeEmailAddress } from './credentials.js';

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

function readHiddenLine(prompt: string): Promise<string> {
  if (!stdin.isTTY || !stdout.isTTY || !stdin.setRawMode) {
    throw new Error('Skjult adgangskodeinput kræver en interaktiv terminal.');
  }

  return new Promise((resolve, reject) => {
    let value = '';
    const finish = () => {
      stdin.off('data', onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write('\n');
    };
    const onData = (chunk: Buffer | string) => {
      const input = chunk.toString();
      for (const character of input) {
        if (character === '\u0003') {
          finish();
          reject(new Error('Oprettelsen blev afbrudt.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          finish();
          resolve(value);
          return;
        }
        if (character === '\u007f' || character === '\b') {
          if (value.length > 0) {
            value = value.slice(0, -1);
            stdout.write('\b \b');
          }
          continue;
        }
        if (character >= ' ') {
          value += character;
          stdout.write('*');
        }
      }
    };

    stdout.write(prompt);
    stdin.setEncoding('utf8');
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on('data', onData);
  });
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

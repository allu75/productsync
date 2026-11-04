import { loadEnvironment } from '../config/env.js';
import { recordManualMatchDecision } from '../matching/manual-match-decision.js';
import type { VariantMatchResult } from '../matching/variant-matcher.js';
import { createDatabase } from './database.js';
import {
  findManualMatchDecision,
  listManualMatchDecisionHistory,
  ManualMatchDecisionConflictError,
  saveManualMatchDecision,
} from './manual-match-decision-repository.js';

function argument(name: string): string | null {
  const index = process.argv.indexOf(name);
  return index >= 0 ? (process.argv[index + 1] ?? null) : null;
}

const email = argument('--email')?.trim().toLocaleLowerCase('en-US');
if (!email) {
  throw new Error('Angiv administratorens e-mail med --email.');
}

const database = createDatabase(loadEnvironment());
const suffix = Date.now().toString();
const decisionId = `match-decision-check-${suffix}`;
const importRunId = `match-import-check-${suffix}`;

try {
  const actor = await database
    .selectFrom('users')
    .select(['id', 'active'])
    .where('email', '=', email)
    .where('role', '=', 'admin')
    .executeTakeFirst();
  if (!actor || actor.active !== 1) {
    throw new Error('Den angivne aktive administratorkonto blev ikke fundet.');
  }

  const automaticMatch: VariantMatchResult = {
    candidateKey: 'group:REPOSITORY-CHECK',
    sourceVariantIndex: 0,
    sourceRecordIndex: 1,
    status: 'unmatched',
    reason: 'NO_IDENTIFIER_MATCH',
    destination: null,
    candidates: [],
    normalizedIdentifiers: {
      ean: null,
      sku: 'REPOSITORY-CHECK-SKU',
      eanValidation: 'missing',
    },
  };
  const decision = recordManualMatchDecision(
    automaticMatch,
    { action: 'create-new', destination: null, note: 'Midlertidig kontrol.' },
    {
      decisionId,
      importRunId,
      actorUserId: actor.id,
      decidedAt: new Date().toISOString(),
    },
  );

  await saveManualMatchDecision(database, decision);
  await saveManualMatchDecision(database, decision);

  const [stored, history] = await Promise.all([
    findManualMatchDecision(database, decisionId),
    listManualMatchDecisionHistory(database, {
      importRunId,
      candidateKey: automaticMatch.candidateKey,
      sourceVariantIndex: 0,
    }),
  ]);
  if (!stored || history.length !== 1 || history[0]?.decisionId !== decisionId) {
    throw new Error('Matchbeslutningen kunne ikke genindlæses entydigt.');
  }

  try {
    await saveManualMatchDecision(database, {
      ...decision,
      action: 'ignore',
      destination: null,
    });
    throw new Error('Repositoryet accepterede et genbrugt id med andet indhold.');
  } catch (error) {
    if (!(error instanceof ManualMatchDecisionConflictError)) throw error;
  }

  console.log(
    `Matchbeslutning ${decisionId}: append-only lagring, genlæsning og idempotent dubletkontrol blev verificeret. Ingen import eller PrestaShop-skrivning blev udført.`,
  );
} finally {
  await database
    .deleteFrom('manual_match_decisions')
    .where('id', '=', decisionId)
    .execute();
  await database.destroy();
}

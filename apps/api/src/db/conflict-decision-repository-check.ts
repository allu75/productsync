import { loadEnvironment } from '../config/env.js';
import { compareField } from '../conflicts/field-comparison.js';
import { recordConflictDecision } from '../conflicts/conflict-decision.js';
import { createDatabase } from './database.js';
import {
  ConflictDecisionConflictError,
  findConflictDecision,
  listConflictDecisionHistory,
  saveConflictDecision,
} from './conflict-decision-repository.js';

function argument(name: string): string | null {
  const index = process.argv.indexOf(name);
  return index >= 0 ? (process.argv[index + 1] ?? null) : null;
}

const email = argument('--email')?.trim().toLocaleLowerCase('en-US');
if (!email) throw new Error('Angiv administratorens e-mail med --email.');

const database = createDatabase(loadEnvironment());
const suffix = Date.now().toString();
const decisionId = `conflict-decision-check-${suffix}`;
const importRunId = `conflict-import-check-${suffix}`;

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

  const decision = recordConflictDecision(
    compareField({
      field: 'weightGrams',
      existingValue: 780,
      supplierValue: 800,
      matchAssurance: 'manual-confirmed',
    }),
    { action: 'use-supplier', note: 'Midlertidig repository-kontrol.' },
    {
      decisionId,
      importRunId,
      candidateKey: 'group:REPOSITORY-CHECK',
      sourceVariantIndex: 0,
      destination: { productId: 20, variantId: null },
      actorUserId: actor.id,
      decidedAt: new Date().toISOString(),
    },
  );

  await saveConflictDecision(database, decision);
  await saveConflictDecision(database, decision);
  const [stored, history] = await Promise.all([
    findConflictDecision(database, decisionId),
    listConflictDecisionHistory(database, {
      importRunId,
      candidateKey: decision.candidateKey,
      sourceVariantIndex: 0,
      field: 'weightGrams',
    }),
  ]);
  if (!stored || history.length !== 1 || history[0]?.decisionId !== decisionId) {
    throw new Error('Konfliktbeslutningen kunne ikke genindlæses entydigt.');
  }

  try {
    await saveConflictDecision(database, { ...decision, note: 'Andet indhold.' });
    throw new Error('Repositoryet accepterede et genbrugt id med andet indhold.');
  } catch (error) {
    if (!(error instanceof ConflictDecisionConflictError)) throw error;
  }

  console.log(
    `Konfliktbeslutning ${decisionId}: append-only lagring, snapshot, genlæsning og idempotent dubletkontrol blev verificeret. Ingen ændringsplan eller PrestaShop-skrivning blev udført.`,
  );
} finally {
  await database.deleteFrom('conflict_decisions').where('id', '=', decisionId).execute();
  await database.destroy();
}

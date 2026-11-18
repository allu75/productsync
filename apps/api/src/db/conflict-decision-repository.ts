import type { Kysely, Selectable } from 'kysely';
import {
  conflictDecisionSchema,
  type ConflictDecision,
} from '../conflicts/conflict-decision.js';
import type { ConflictDecisions, DB, JsonValue } from './generated.js';

type DecisionRow = Selectable<ConflictDecisions>;

export class ConflictDecisionConflictError extends Error {
  readonly code = 'CONFLICT_DECISION_CONFLICT';

  constructor(message: string) {
    super(message);
    this.name = 'ConflictDecisionConflictError';
  }
}

export class StoredConflictDecisionInvalidError extends Error {
  readonly code = 'STORED_CONFLICT_DECISION_INVALID';

  constructor(message: string) {
    super(message);
    this.name = 'StoredConflictDecisionInvalidError';
  }
}

function parseStoredJson(value: JsonValue | string): unknown {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    throw new StoredConflictDecisionInvalidError(
      'Den gemte konfliktbeslutning indeholdt ugyldig JSON.',
    );
  }
}

function normalizeDecision(input: ConflictDecision): ConflictDecision {
  const decision = conflictDecisionSchema.parse(input);
  return {
    ...decision,
    decidedAt: new Date(decision.decidedAt).toISOString(),
  };
}

export function encodeConflictDecisionRow(input: ConflictDecision) {
  const decision = normalizeDecision(input);
  return {
    id: decision.decisionId,
    import_run_id: decision.importRunId,
    candidate_key: decision.candidateKey,
    source_variant_index: decision.sourceVariantIndex,
    destination_product_id: decision.destination.productId,
    destination_variant_id: decision.destination.variantId,
    field_name: decision.field,
    actor_user_id: decision.actorUserId,
    decided_at: new Date(decision.decidedAt),
    action: decision.action,
    selected_value_json: JSON.stringify(decision.selectedValue),
    note: decision.note,
    comparison_snapshot_json: JSON.stringify(decision.comparisonSnapshot),
  };
}

export function decodeConflictDecisionRow(row: DecisionRow): ConflictDecision {
  const base = {
    decisionId: row.id,
    importRunId: row.import_run_id,
    candidateKey: row.candidate_key,
    sourceVariantIndex: row.source_variant_index,
    destination: {
      productId: row.destination_product_id,
      variantId: row.destination_variant_id,
    },
    field: row.field_name,
    actorUserId: row.actor_user_id,
    decidedAt: row.decided_at.toISOString(),
    action: row.action,
    note: row.note,
    comparisonSnapshot: parseStoredJson(row.comparison_snapshot_json),
  };
  const parsedValue = parseStoredJson(row.selected_value_json);
  const parsed = conflictDecisionSchema.safeParse({
    ...base,
    selectedValue: parsedValue,
  });
  if (parsed.success) return parsed.data;

  // mysql2 may already have decoded a JSON string primitive. In that case a
  // numeric-looking EAN or decimal string must not be parsed a second time.
  if (typeof row.selected_value_json === 'string') {
    const alreadyDecoded = conflictDecisionSchema.safeParse({
      ...base,
      selectedValue: row.selected_value_json,
    });
    if (alreadyDecoded.success) return alreadyDecoded.data;
  }

  throw new StoredConflictDecisionInvalidError(
    'Den gemte konfliktbeslutning havde et ugyldigt eller modstridende format.',
  );
}

export async function findConflictDecision(
  database: Kysely<DB>,
  decisionId: string,
): Promise<ConflictDecision | null> {
  const row = await database
    .selectFrom('conflict_decisions')
    .selectAll()
    .where('id', '=', decisionId)
    .executeTakeFirst();
  return row ? decodeConflictDecisionRow(row) : null;
}

export async function listConflictDecisionHistory(
  database: Kysely<DB>,
  input: {
    importRunId: string;
    candidateKey: string;
    sourceVariantIndex: number;
    field: ConflictDecision['field'];
  },
): Promise<ConflictDecision[]> {
  const rows = await database
    .selectFrom('conflict_decisions')
    .selectAll()
    .where('import_run_id', '=', input.importRunId)
    .where('candidate_key', '=', input.candidateKey)
    .where('source_variant_index', '=', input.sourceVariantIndex)
    .where('field_name', '=', input.field)
    .orderBy('decided_at', 'desc')
    .orderBy('id', 'desc')
    .execute();
  return rows.map(decodeConflictDecisionRow);
}

export async function listLatestConflictDecisions(
  database: Kysely<DB>,
  input: { importRunId: string; actorUserId: string },
): Promise<ConflictDecision[]> {
  const rows = await database
    .selectFrom('conflict_decisions')
    .selectAll()
    .where('import_run_id', '=', input.importRunId)
    .where('actor_user_id', '=', input.actorUserId)
    .orderBy('decided_at', 'desc')
    .orderBy('id', 'desc')
    .execute();

  const latest = new Map<string, ConflictDecision>();
  for (const row of rows) {
    const decision = decodeConflictDecisionRow(row);
    const key = [
      decision.candidateKey,
      decision.sourceVariantIndex,
      decision.field,
    ].join(':');
    if (!latest.has(key)) latest.set(key, decision);
  }
  return [...latest.values()];
}

export async function saveConflictDecision(
  database: Kysely<DB>,
  input: ConflictDecision,
): Promise<ConflictDecision> {
  const normalized = normalizeDecision(input);
  return database.transaction().execute(async (transaction) => {
    const existing = await findConflictDecision(
      transaction,
      normalized.decisionId,
    );
    if (existing) {
      if (JSON.stringify(existing) === JSON.stringify(normalized)) {
        return existing;
      }
      throw new ConflictDecisionConflictError(
        "Beslutnings-id'et er allerede brugt til en anden konfliktbeslutning.",
      );
    }
    await transaction
      .insertInto('conflict_decisions')
      .values(encodeConflictDecisionRow(normalized))
      .execute();
    return normalized;
  });
}

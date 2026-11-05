import type { Kysely, Selectable } from 'kysely';
import {
  manualMatchDecisionSchema,
  type ManualMatchDecision,
} from '../matching/manual-match-decision.js';
import type { DB, JsonValue, ManualMatchDecisions } from './generated.js';

type DecisionRow = Selectable<ManualMatchDecisions>;

export class ManualMatchDecisionConflictError extends Error {
  readonly code = 'MANUAL_MATCH_DECISION_CONFLICT';

  constructor(message: string) {
    super(message);
    this.name = 'ManualMatchDecisionConflictError';
  }
}

export class StoredManualMatchDecisionInvalidError extends Error {
  readonly code = 'STORED_MANUAL_MATCH_DECISION_INVALID';

  constructor(message: string) {
    super(message);
    this.name = 'StoredManualMatchDecisionInvalidError';
  }
}

function parseStoredJson(value: JsonValue | string): unknown {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    throw new StoredManualMatchDecisionInvalidError(
      'Den gemte matchbeslutning indeholdt ugyldig JSON.',
    );
  }
}

function normalizeDecision(input: ManualMatchDecision): ManualMatchDecision {
  const decision = manualMatchDecisionSchema.parse(input);
  return {
    ...decision,
    decidedAt: new Date(decision.decidedAt).toISOString(),
  };
}

export function encodeManualMatchDecisionRow(input: ManualMatchDecision) {
  const decision = normalizeDecision(input);
  return {
    id: decision.decisionId,
    import_run_id: decision.importRunId,
    candidate_key: decision.candidateKey,
    source_variant_index: decision.sourceVariantIndex,
    source_record_index: decision.sourceRecordIndex,
    actor_user_id: decision.actorUserId,
    decided_at: new Date(decision.decidedAt),
    action: decision.action,
    destination_product_id: decision.destination?.productId ?? null,
    destination_variant_id: decision.destination?.variantId ?? null,
    note: decision.note,
    automatic_match_snapshot_json: JSON.stringify(
      decision.automaticMatchSnapshot,
    ),
  };
}

export function decodeManualMatchDecisionRow(
  row: DecisionRow,
): ManualMatchDecision {
  const parsed = manualMatchDecisionSchema.safeParse({
    decisionId: row.id,
    importRunId: row.import_run_id,
    candidateKey: row.candidate_key,
    sourceVariantIndex: row.source_variant_index,
    sourceRecordIndex: row.source_record_index,
    actorUserId: row.actor_user_id,
    decidedAt: row.decided_at.toISOString(),
    action: row.action,
    destination:
      row.destination_product_id === null
        ? null
        : {
            productId: row.destination_product_id,
            variantId: row.destination_variant_id,
          },
    note: row.note,
    automaticMatchSnapshot: parseStoredJson(
      row.automatic_match_snapshot_json,
    ),
  });
  if (!parsed.success) {
    throw new StoredManualMatchDecisionInvalidError(
      'Den gemte matchbeslutning havde et ugyldigt eller modstridende format.',
    );
  }
  return parsed.data;
}

export async function findManualMatchDecision(
  database: Kysely<DB>,
  decisionId: string,
): Promise<ManualMatchDecision | null> {
  const row = await database
    .selectFrom('manual_match_decisions')
    .selectAll()
    .where('id', '=', decisionId)
    .executeTakeFirst();
  return row ? decodeManualMatchDecisionRow(row) : null;
}

export async function listManualMatchDecisionHistory(
  database: Kysely<DB>,
  input: {
    importRunId: string;
    candidateKey: string;
    sourceVariantIndex: number;
  },
): Promise<ManualMatchDecision[]> {
  const rows = await database
    .selectFrom('manual_match_decisions')
    .selectAll()
    .where('import_run_id', '=', input.importRunId)
    .where('candidate_key', '=', input.candidateKey)
    .where('source_variant_index', '=', input.sourceVariantIndex)
    .orderBy('decided_at', 'desc')
    .orderBy('id', 'desc')
    .execute();
  return rows.map(decodeManualMatchDecisionRow);
}

export function selectLatestManualMatchDecisions(
  decisions: ManualMatchDecision[],
): ManualMatchDecision[] {
  const latest = new Map<string, ManualMatchDecision>();
  for (const decision of decisions) {
    const key = `${decision.candidateKey}\u0000${decision.sourceVariantIndex}`;
    const existing = latest.get(key);
    if (
      !existing ||
      decision.decidedAt > existing.decidedAt ||
      (decision.decidedAt === existing.decidedAt &&
        decision.decisionId > existing.decisionId)
    ) {
      latest.set(key, decision);
    }
  }
  return [...latest.values()].sort(
    (left, right) =>
      left.sourceRecordIndex - right.sourceRecordIndex ||
      left.sourceVariantIndex - right.sourceVariantIndex ||
      left.candidateKey.localeCompare(right.candidateKey),
  );
}

export async function listLatestManualMatchDecisions(
  database: Kysely<DB>,
  input: { importRunId: string; actorUserId: string },
): Promise<ManualMatchDecision[]> {
  const rows = await database
    .selectFrom('manual_match_decisions')
    .selectAll()
    .where('import_run_id', '=', input.importRunId)
    .where('actor_user_id', '=', input.actorUserId)
    .orderBy('decided_at', 'desc')
    .orderBy('id', 'desc')
    .execute();
  return selectLatestManualMatchDecisions(
    rows.map(decodeManualMatchDecisionRow),
  );
}

export async function saveManualMatchDecision(
  database: Kysely<DB>,
  input: ManualMatchDecision,
): Promise<ManualMatchDecision> {
  const normalized = normalizeDecision(input);
  return database.transaction().execute(async (transaction) => {
    const existing = await findManualMatchDecision(
      transaction,
      normalized.decisionId,
    );
    if (existing) {
      if (JSON.stringify(existing) === JSON.stringify(normalized)) {
        return existing;
      }
      throw new ManualMatchDecisionConflictError(
        'Beslutnings-id\'et er allerede brugt til en anden matchbeslutning.',
      );
    }
    await transaction
      .insertInto('manual_match_decisions')
      .values(encodeManualMatchDecisionRow(normalized))
      .execute();
    return normalized;
  });
}

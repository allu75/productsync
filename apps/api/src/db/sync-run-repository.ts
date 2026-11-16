import type { Kysely, Selectable } from 'kysely';
import {
  prepareSelectiveRetrySyncRun,
  prepareSyncRun,
  type PreparedSyncAction,
  type PreparedSyncRun,
  type PrepareSyncRunContext,
  type RetrySourceRun,
} from '../synchronization/sync-run.js';
import {
  findChangePlan,
  findChangePlanApproval,
  parseStoredJson,
} from './change-plan-repository.js';
import type { DB, SyncRunActions, SyncRuns } from './generated.js';

type SyncRunRow = Selectable<SyncRuns>;
type SyncRunActionRow = Selectable<SyncRunActions>;

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, entry]) => [key, canonicalize(entry)]),
    );
  }
  return value;
}

function valuesEqual(left: unknown, right: unknown): boolean {
  return (
    JSON.stringify(canonicalize(left)) === JSON.stringify(canonicalize(right))
  );
}

export class SyncRunPersistenceConflictError extends Error {
  readonly code = 'SYNC_RUN_PERSISTENCE_CONFLICT';

  constructor(message: string) {
    super(message);
    this.name = 'SyncRunPersistenceConflictError';
  }
}

export class StoredSyncRunInvalidError extends Error {
  readonly code = 'STORED_SYNC_RUN_INVALID';

  constructor(message: string) {
    super(message);
    this.name = 'StoredSyncRunInvalidError';
  }
}

export class ApprovedChangePlanNotFoundError extends Error {
  readonly code = 'APPROVED_CHANGE_PLAN_NOT_FOUND';

  constructor(planId: string) {
    super(`Der findes ingen valideret og godkendt plan med id "${planId}".`);
    this.name = 'ApprovedChangePlanNotFoundError';
  }
}

export function encodePreparedSyncRunRows(run: PreparedSyncRun) {
  return {
    run: {
      id: run.runId,
      plan_id: run.planId,
      approval_id: run.approvalId,
      plan_fingerprint: run.planFingerprint,
      initiated_by_user_id: run.initiatedByUserId,
      retry_of_run_id: run.retryOfRunId,
      status: run.status,
      prepared_at: new Date(run.preparedAt),
      started_at: null,
      completed_at: null,
    },
    actions: run.actions.map((action) => ({
      id: action.actionId,
      run_id: run.runId,
      action_index: action.actionIndex,
      action_type: action.actionType,
      status: action.status,
      candidate_key: action.candidateKey,
      source_variant_indexes_json: JSON.stringify(action.sourceVariantIndexes),
      destination_product_id: action.destination?.productId ?? null,
      destination_variant_id: action.destination?.variantId ?? null,
      field_name: action.field,
      action_json: JSON.stringify(action.actionSnapshot),
      error_code: null,
      error_message: null,
      started_at: null,
      completed_at: null,
    })),
  };
}

function actionRowMatchesExpected(
  row: SyncRunActionRow,
  expected: PreparedSyncAction,
  runId: string,
): boolean {
  return (
    row.id === expected.actionId &&
    row.run_id === runId &&
    row.action_index === expected.actionIndex &&
    row.action_type === expected.actionType &&
    row.status === 'pending' &&
    row.candidate_key === expected.candidateKey &&
    valuesEqual(
      parseStoredJson(row.source_variant_indexes_json),
      expected.sourceVariantIndexes,
    ) &&
    row.destination_product_id === (expected.destination?.productId ?? null) &&
    row.destination_variant_id === (expected.destination?.variantId ?? null) &&
    row.field_name === expected.field &&
    valuesEqual(parseStoredJson(row.action_json), expected.actionSnapshot) &&
    row.error_code === null &&
    row.error_message === null &&
    row.started_at === null &&
    row.completed_at === null
  );
}

export function decodePreparedSyncRunRows(
  row: SyncRunRow,
  actionRows: SyncRunActionRow[],
  expected: PreparedSyncRun,
): PreparedSyncRun {
  const orderedRows = [...actionRows].sort(
    (left, right) => left.action_index - right.action_index,
  );
  const rowMatches =
    row.id === expected.runId &&
    row.plan_id === expected.planId &&
    row.approval_id === expected.approvalId &&
    row.plan_fingerprint === expected.planFingerprint &&
    row.initiated_by_user_id === expected.initiatedByUserId &&
    row.retry_of_run_id === expected.retryOfRunId &&
    row.status === 'prepared' &&
    row.prepared_at.toISOString() === expected.preparedAt &&
    row.started_at === null &&
    row.completed_at === null;
  const actionsMatch =
    orderedRows.length === expected.actions.length &&
    orderedRows.every((actionRow, index) =>
      actionRowMatchesExpected(actionRow, expected.actions[index]!, row.id),
    );

  if (!rowMatches || !actionsMatch) {
    throw new StoredSyncRunInvalidError(
      'Den gemte synkroniseringskørsel stemte ikke overens med den godkendte plan.',
    );
  }
  return structuredClone(expected);
}

async function loadPreparedSyncRun(
  database: Kysely<DB>,
  row: SyncRunRow,
): Promise<PreparedSyncRun> {
  const [plan, approval, actionRows] = await Promise.all([
    findChangePlan(database, row.plan_id),
    findChangePlanApproval(database, row.plan_id),
    database
      .selectFrom('sync_run_actions')
      .selectAll()
      .where('run_id', '=', row.id)
      .orderBy('action_index')
      .execute(),
  ]);
  if (!plan || !approval || approval.approvalId !== row.approval_id) {
    throw new StoredSyncRunInvalidError(
      'Kørslen refererede ikke til en gyldig gemt plan og godkendelse.',
    );
  }
  const context = {
    runId: row.id,
    initiatedByUserId: row.initiated_by_user_id,
    preparedAt: row.prepared_at.toISOString(),
    retryOfRunId: row.retry_of_run_id,
  };
  const retrySource = row.retry_of_run_id
    ? await loadRetrySourceRun(database, row.retry_of_run_id)
    : null;
  if (row.retry_of_run_id && !retrySource) {
    throw new StoredSyncRunInvalidError(
      'Retry-kørslen refererede ikke til en eksisterende oprindelig kørsel.',
    );
  }
  const expected = retrySource
    ? prepareSelectiveRetrySyncRun(plan, approval, retrySource, context)
    : prepareSyncRun(plan, approval, context);
  return decodePreparedSyncRunRows(row, actionRows, expected);
}

async function loadRetrySourceRun(
  database: Kysely<DB>,
  runId: string,
): Promise<RetrySourceRun | null> {
  const row = await database
    .selectFrom('sync_runs')
    .select(['id', 'status'])
    .where('id', '=', runId)
    .executeTakeFirst();
  if (!row) return null;
  const actions = await database
    .selectFrom('sync_run_actions')
    .select(['action_index', 'status'])
    .where('run_id', '=', runId)
    .orderBy('action_index')
    .execute();
  const runStatuses: RetrySourceRun['status'][] = [
    'prepared',
    'running',
    'completed',
    'partially-failed',
    'failed',
  ];
  const actionStatuses: RetrySourceRun['actions'][number]['status'][] = [
    'pending',
    'succeeded',
    'blocked',
    'failed',
  ];
  if (
    !runStatuses.includes(row.status as RetrySourceRun['status']) ||
    actions.some(
      ({ status }) =>
        !actionStatuses.includes(
          status as RetrySourceRun['actions'][number]['status'],
        ),
    )
  ) {
    throw new StoredSyncRunInvalidError(
      'Den oprindelige retry-kørsel havde en ukendt status.',
    );
  }
  return {
    runId: row.id,
    status: row.status as RetrySourceRun['status'],
    actions: actions.map((action) => ({
      actionIndex: action.action_index,
      status: action.status as RetrySourceRun['actions'][number]['status'],
    })),
  };
}

export async function findPreparedSyncRun(
  database: Kysely<DB>,
  runId: string,
): Promise<PreparedSyncRun | null> {
  const row = await database
    .selectFrom('sync_runs')
    .selectAll()
    .where('id', '=', runId)
    .executeTakeFirst();
  return row ? loadPreparedSyncRun(database, row) : null;
}

function runsEqual(left: PreparedSyncRun, right: PreparedSyncRun): boolean {
  return valuesEqual(left, right);
}

export async function createPreparedSyncRun(
  database: Kysely<DB>,
  planId: string,
  context: PrepareSyncRunContext,
): Promise<PreparedSyncRun> {
  return database.transaction().execute(async (transaction) => {
    const [plan, approval] = await Promise.all([
      findChangePlan(transaction, planId),
      findChangePlanApproval(transaction, planId),
    ]);
    if (!plan || !approval) {
      throw new ApprovedChangePlanNotFoundError(planId);
    }
    let retrySource: RetrySourceRun | null = null;
    if (context.retryOfRunId) {
      const previous = await transaction
        .selectFrom('sync_runs')
        .select(['id', 'plan_id'])
        .where('id', '=', context.retryOfRunId)
        .executeTakeFirst();
      if (!previous || previous.plan_id !== planId) {
        throw new SyncRunPersistenceConflictError(
          'Retry-kørslen refererer ikke til en tidligere kørsel af samme plan.',
        );
      }
      retrySource = await loadRetrySourceRun(transaction, context.retryOfRunId);
    }

    const prepared = retrySource
      ? prepareSelectiveRetrySyncRun(plan, approval, retrySource, context)
      : prepareSyncRun(plan, approval, context);
    const existing = await findPreparedSyncRun(transaction, context.runId);
    if (existing) {
      if (!runsEqual(existing, prepared)) {
        throw new SyncRunPersistenceConflictError(
          'Run-id findes allerede med et andet indhold.',
        );
      }
      return existing;
    }

    const encoded = encodePreparedSyncRunRows(prepared);
    await transaction.insertInto('sync_runs').values(encoded.run).execute();
    await transaction
      .insertInto('sync_run_actions')
      .values(encoded.actions)
      .execute();

    const stored = await findPreparedSyncRun(transaction, context.runId);
    if (!stored) {
      throw new StoredSyncRunInvalidError(
        'Den oprettede synkroniseringskørsel kunne ikke genindlæses.',
      );
    }
    return stored;
  });
}

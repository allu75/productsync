import type { Kysely, Transaction } from 'kysely';
import {
  deriveCompletedSyncRunStatus,
  recordSyncActionResultCommandSchema,
  recordSyncActionResultContextSchema,
  startSyncRun,
  startSyncRunContextSchema,
  completeSyncRunContextSchema,
  SyncRunLifecycleError,
  type SyncActionStatus,
} from '../synchronization/sync-run-lifecycle.js';
import type { DB } from './generated.js';
import { findPreparedSyncRun } from './sync-run-repository.js';

type Database = Kysely<DB> | Transaction<DB>;

export type StoredSyncRunProgress = {
  runId: string;
  status: 'prepared' | 'running' | 'completed' | 'partially-failed' | 'failed';
  startedAt: string | null;
  completedAt: string | null;
  startedByUserId: string | null;
  summary: {
    totalActions: number;
    pendingActions: number;
    succeededActions: number;
    blockedActions: number;
    failedActions: number;
  };
};

export type StoredSyncRunHistoryItem = StoredSyncRunProgress & {
  planId: string;
  initiatedByUserId: string;
  retryOfRunId: string | null;
  preparedAt: string;
};

export class SyncRunTransitionConflictError extends Error {
  readonly code = 'SYNC_RUN_TRANSITION_CONFLICT';

  constructor(message: string) {
    super(message);
    this.name = 'SyncRunTransitionConflictError';
  }
}

export class StoredSyncRunNotFoundError extends Error {
  readonly code = 'STORED_SYNC_RUN_NOT_FOUND';

  constructor(runId: string) {
    super(`Synkroniseringskørslen "${runId}" findes ikke.`);
    this.name = 'StoredSyncRunNotFoundError';
  }
}

function canonicalTime(value: string): string {
  return new Date(value).toISOString();
}

function timeEquals(value: Date | null, expected: string): boolean {
  return value?.toISOString() === canonicalTime(expected);
}

function ensureNotBefore(value: string, earliest: string): void {
  if (new Date(value).getTime() < new Date(earliest).getTime()) {
    throw new SyncRunLifecycleError(
      'INVALID_TIME_ORDER',
      'Et resultatmåletidspunkt må ikke ligge før det foregående tidspunkt.',
    );
  }
}

function countStatuses(statuses: string[]) {
  const count = (status: SyncActionStatus) =>
    statuses.filter((value) => value === status).length;
  return {
    totalActions: statuses.length,
    pendingActions: count('pending'),
    succeededActions: count('succeeded'),
    blockedActions: count('blocked'),
    failedActions: count('failed'),
  };
}

export async function readStoredSyncRunProgress(
  database: Database,
  runId: string,
): Promise<StoredSyncRunProgress> {
  const [run, actions] = await Promise.all([
    database
      .selectFrom('sync_runs')
      .select([
        'id',
        'status',
        'started_at',
        'completed_at',
        'started_by_user_id',
      ])
      .where('id', '=', runId)
      .executeTakeFirst(),
    database
      .selectFrom('sync_run_actions')
      .select('status')
      .where('run_id', '=', runId)
      .execute(),
  ]);
  if (!run) throw new StoredSyncRunNotFoundError(runId);
  if (
    ![
      'prepared',
      'running',
      'completed',
      'partially-failed',
      'failed',
    ].includes(run.status)
  ) {
    throw new SyncRunTransitionConflictError('Kørslen har en ukendt status.');
  }
  return {
    runId: run.id,
    status: run.status as StoredSyncRunProgress['status'],
    startedAt: run.started_at?.toISOString() ?? null,
    completedAt: run.completed_at?.toISOString() ?? null,
    startedByUserId: run.started_by_user_id,
    summary: countStatuses(actions.map((action) => action.status)),
  };
}

export async function listStoredSyncRunsForUser(
  database: Database,
  actorUserId: string,
  limit = 50,
): Promise<StoredSyncRunHistoryItem[]> {
  const runs = await database
    .selectFrom('sync_runs')
    .select([
      'id',
      'plan_id',
      'initiated_by_user_id',
      'retry_of_run_id',
      'prepared_at',
    ])
    .where('initiated_by_user_id', '=', actorUserId)
    .orderBy('prepared_at', 'desc')
    .limit(limit)
    .execute();

  return Promise.all(
    runs.map(async (run) => ({
      ...(await readStoredSyncRunProgress(database, run.id)),
      planId: run.plan_id,
      initiatedByUserId: run.initiated_by_user_id,
      retryOfRunId: run.retry_of_run_id,
      preparedAt: run.prepared_at.toISOString(),
    })),
  );
}

export async function startStoredSyncRun(
  database: Kysely<DB>,
  runId: string,
  contextInput: unknown,
): Promise<StoredSyncRunProgress> {
  const context = startSyncRunContextSchema.parse(contextInput);
  return database.transaction().execute(async (transaction) => {
    const row = await transaction
      .selectFrom('sync_runs')
      .selectAll()
      .where('id', '=', runId)
      .forUpdate()
      .executeTakeFirst();
    if (!row) throw new StoredSyncRunNotFoundError(runId);
    if (
      row.status === 'running' &&
      timeEquals(row.started_at, context.startedAt) &&
      row.started_by_user_id === context.actorUserId
    ) {
      return readStoredSyncRunProgress(transaction, runId);
    }
    if (row.status !== 'prepared') {
      throw new SyncRunTransitionConflictError(
        'Kun en forberedt kørsel kan startes.',
      );
    }
    const prepared = await findPreparedSyncRun(transaction, runId);
    if (!prepared) throw new StoredSyncRunNotFoundError(runId);
    const running = startSyncRun(prepared, context);
    const result = await transaction
      .updateTable('sync_runs')
      .set({
        status: 'running',
        started_at: new Date(running.startedAt),
        started_by_user_id: context.actorUserId,
      })
      .where('id', '=', runId)
      .where('status', '=', 'prepared')
      .executeTakeFirst();
    if (result.numUpdatedRows !== 1n) {
      throw new SyncRunTransitionConflictError(
        'Kørslen kunne ikke startes atomisk.',
      );
    }
    return readStoredSyncRunProgress(transaction, runId);
  });
}

export async function recordStoredSyncActionResult(
  database: Kysely<DB>,
  runId: string,
  commandInput: unknown,
  contextInput: unknown,
): Promise<StoredSyncRunProgress> {
  const command = recordSyncActionResultCommandSchema.parse(commandInput);
  const context = recordSyncActionResultContextSchema.parse(contextInput);
  return database.transaction().execute(async (transaction) => {
    const run = await transaction
      .selectFrom('sync_runs')
      .select(['status', 'started_at'])
      .where('id', '=', runId)
      .forUpdate()
      .executeTakeFirst();
    if (!run) throw new StoredSyncRunNotFoundError(runId);
    if (run.status !== 'running' || !run.started_at) {
      throw new SyncRunTransitionConflictError(
        'Handlingsresultater kan kun registreres på en kørende kørsel.',
      );
    }
    ensureNotBefore(context.startedAt, run.started_at.toISOString());
    ensureNotBefore(context.completedAt, context.startedAt);

    const action = await transaction
      .selectFrom('sync_run_actions')
      .selectAll()
      .where('id', '=', command.actionId)
      .where('run_id', '=', runId)
      .forUpdate()
      .executeTakeFirst();
    if (!action) {
      throw new SyncRunLifecycleError(
        'ACTION_NOT_FOUND',
        'Handlingen findes ikke i synkroniseringskørslen.',
      );
    }
    if (action.status !== 'pending') {
      const sameResult =
        action.status === command.status &&
        action.error_code === (command.error?.code ?? null) &&
        action.error_message === (command.error?.message ?? null) &&
        timeEquals(action.started_at, context.startedAt) &&
        timeEquals(action.completed_at, context.completedAt);
      if (sameResult) return readStoredSyncRunProgress(transaction, runId);
      throw new SyncRunTransitionConflictError(
        'Handlingen har allerede et andet afsluttet resultat.',
      );
    }

    const result = await transaction
      .updateTable('sync_run_actions')
      .set({
        status: command.status,
        error_code: command.error?.code ?? null,
        error_message: command.error?.message ?? null,
        started_at: new Date(canonicalTime(context.startedAt)),
        completed_at: new Date(canonicalTime(context.completedAt)),
      })
      .where('id', '=', command.actionId)
      .where('run_id', '=', runId)
      .where('status', '=', 'pending')
      .executeTakeFirst();
    if (result.numUpdatedRows !== 1n) {
      throw new SyncRunTransitionConflictError(
        'Handlingsresultatet kunne ikke registreres atomisk.',
      );
    }
    return readStoredSyncRunProgress(transaction, runId);
  });
}

export async function completeStoredSyncRun(
  database: Kysely<DB>,
  runId: string,
  contextInput: unknown,
): Promise<StoredSyncRunProgress> {
  const context = completeSyncRunContextSchema.parse(contextInput);
  return database.transaction().execute(async (transaction) => {
    const row = await transaction
      .selectFrom('sync_runs')
      .selectAll()
      .where('id', '=', runId)
      .forUpdate()
      .executeTakeFirst();
    if (!row) throw new StoredSyncRunNotFoundError(runId);
    if (
      ['completed', 'partially-failed', 'failed'].includes(row.status) &&
      timeEquals(row.completed_at, context.completedAt)
    ) {
      return readStoredSyncRunProgress(transaction, runId);
    }
    if (row.status !== 'running' || !row.started_at) {
      throw new SyncRunTransitionConflictError(
        'Kun en kørende kørsel kan afsluttes.',
      );
    }
    ensureNotBefore(context.completedAt, row.started_at.toISOString());
    const progress = await readStoredSyncRunProgress(transaction, runId);
    const status = deriveCompletedSyncRunStatus(progress.summary);
    const result = await transaction
      .updateTable('sync_runs')
      .set({
        status,
        completed_at: new Date(canonicalTime(context.completedAt)),
      })
      .where('id', '=', runId)
      .where('status', '=', 'running')
      .executeTakeFirst();
    if (result.numUpdatedRows !== 1n) {
      throw new SyncRunTransitionConflictError(
        'Kørslen kunne ikke afsluttes atomisk.',
      );
    }
    return readStoredSyncRunProgress(transaction, runId);
  });
}

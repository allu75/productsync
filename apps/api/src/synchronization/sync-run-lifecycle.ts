import { z } from 'zod';
import type { PreparedSyncAction, PreparedSyncRun } from './sync-run.js';

const timestampSchema = z.iso.datetime({ offset: true });

export const startSyncRunContextSchema = z
  .object({
    startedAt: timestampSchema,
    actorUserId: z.string().trim().min(1).max(128),
  })
  .strict();

export const recordSyncActionResultCommandSchema = z
  .object({
    actionId: z.string().trim().min(1).max(128),
    status: z.enum(['succeeded', 'blocked', 'failed']),
    error: z
      .object({
        code: z.string().trim().min(1).max(128),
        message: z.string().trim().min(1).max(1000),
      })
      .strict()
      .nullable(),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.status === 'succeeded' && value.error !== null) {
      context.addIssue({
        code: 'custom',
        path: ['error'],
        message: 'En gennemført handling må ikke have en fejl.',
      });
    }
    if (value.status !== 'succeeded' && value.error === null) {
      context.addIssue({
        code: 'custom',
        path: ['error'],
        message: 'En blokeret eller fejlet handling skal have en fejlårsag.',
      });
    }
  });

export const recordSyncActionResultContextSchema = z
  .object({ startedAt: timestampSchema, completedAt: timestampSchema })
  .strict();

export const completeSyncRunContextSchema = z
  .object({ completedAt: timestampSchema })
  .strict();

export type SyncActionStatus = 'pending' | 'succeeded' | 'blocked' | 'failed';

export type SyncActionError = { code: string; message: string };

export type RunningSyncAction = Omit<PreparedSyncAction, 'status' | 'error'> & {
  status: SyncActionStatus;
  error: SyncActionError | null;
  startedAt: string | null;
  completedAt: string | null;
};

type SyncRunSummary = {
  totalActions: number;
  pendingActions: number;
  succeededActions: number;
  blockedActions: number;
  failedActions: number;
};

export type RunningSyncRun = Omit<
  PreparedSyncRun,
  'status' | 'startedAt' | 'actions' | 'summary'
> & {
  status: 'running';
  startedAt: string;
  completedAt: null;
  actions: RunningSyncAction[];
  summary: SyncRunSummary;
};

export type CompletedSyncRun = Omit<
  RunningSyncRun,
  'status' | 'completedAt'
> & {
  status: 'completed' | 'partially-failed' | 'failed';
  completedAt: string;
};

export class SyncRunLifecycleError extends Error {
  readonly code:
    | 'INVALID_TIME_ORDER'
    | 'ACTION_NOT_FOUND'
    | 'ACTION_ALREADY_FINISHED'
    | 'PENDING_ACTIONS_REMAIN';

  constructor(code: SyncRunLifecycleError['code'], message: string) {
    super(message);
    this.name = 'SyncRunLifecycleError';
    this.code = code;
  }
}

function canonicalTime(value: string): string {
  return new Date(value).toISOString();
}

function ensureNotBefore(value: string, earliest: string): void {
  if (new Date(value).getTime() < new Date(earliest).getTime()) {
    throw new SyncRunLifecycleError(
      'INVALID_TIME_ORDER',
      'Et resultatmåletidspunkt må ikke ligge før det foregående tidspunkt.',
    );
  }
}

function summarize(actions: RunningSyncAction[]): SyncRunSummary {
  return {
    totalActions: actions.length,
    pendingActions: actions.filter((action) => action.status === 'pending')
      .length,
    succeededActions: actions.filter((action) => action.status === 'succeeded')
      .length,
    blockedActions: actions.filter((action) => action.status === 'blocked')
      .length,
    failedActions: actions.filter((action) => action.status === 'failed')
      .length,
  };
}

export function deriveCompletedSyncRunStatus(
  summary: SyncRunSummary,
): CompletedSyncRun['status'] {
  if (summary.pendingActions > 0) {
    throw new SyncRunLifecycleError(
      'PENDING_ACTIONS_REMAIN',
      'Kørslen kan ikke afsluttes, mens handlinger stadig afventer.',
    );
  }
  return summary.succeededActions === summary.totalActions
    ? 'completed'
    : summary.succeededActions > 0
      ? 'partially-failed'
      : 'failed';
}

export function startSyncRun(
  run: PreparedSyncRun,
  contextInput: unknown,
): RunningSyncRun {
  const context = startSyncRunContextSchema.parse(contextInput);
  ensureNotBefore(context.startedAt, run.preparedAt);
  const actions: RunningSyncAction[] = run.actions.map((action) => ({
    ...structuredClone(action),
    startedAt: null,
    completedAt: null,
  }));
  return {
    ...structuredClone(run),
    status: 'running',
    startedAt: canonicalTime(context.startedAt),
    completedAt: null,
    actions,
    summary: summarize(actions),
  };
}

export function recordSyncActionResult(
  run: RunningSyncRun,
  commandInput: unknown,
  contextInput: unknown,
): RunningSyncRun {
  const command = recordSyncActionResultCommandSchema.parse(commandInput);
  const context = recordSyncActionResultContextSchema.parse(contextInput);
  ensureNotBefore(context.startedAt, run.startedAt);
  ensureNotBefore(context.completedAt, context.startedAt);
  const actionIndex = run.actions.findIndex(
    (action) => action.actionId === command.actionId,
  );
  if (actionIndex < 0) {
    throw new SyncRunLifecycleError(
      'ACTION_NOT_FOUND',
      'Handlingen findes ikke i synkroniseringskørslen.',
    );
  }
  if (run.actions[actionIndex]!.status !== 'pending') {
    throw new SyncRunLifecycleError(
      'ACTION_ALREADY_FINISHED',
      'Handlingen har allerede et afsluttet resultat.',
    );
  }

  const actions = structuredClone(run.actions);
  actions[actionIndex] = {
    ...actions[actionIndex]!,
    status: command.status,
    error: command.error ? { ...command.error } : null,
    startedAt: canonicalTime(context.startedAt),
    completedAt: canonicalTime(context.completedAt),
  };
  return { ...structuredClone(run), actions, summary: summarize(actions) };
}

export function completeSyncRun(
  run: RunningSyncRun,
  contextInput: unknown,
): CompletedSyncRun {
  const context = completeSyncRunContextSchema.parse(contextInput);
  ensureNotBefore(context.completedAt, run.startedAt);
  const summary = summarize(run.actions);
  const status = deriveCompletedSyncRunStatus(summary);
  return {
    ...structuredClone(run),
    status,
    completedAt: canonicalTime(context.completedAt),
    summary,
  };
}

import { z } from 'zod';
import {
  approvalMatchesPlan,
  type ChangePlanApproval,
} from '../planning/change-plan-approval.js';
import type {
  ChangePlan,
  PlannedFieldUpdate,
} from '../planning/change-plan.js';

export const prepareSyncRunContextSchema = z
  .object({
    runId: z.string().trim().min(1).max(96),
    initiatedByUserId: z.string().trim().min(1).max(128),
    preparedAt: z.iso.datetime({ offset: true }),
    retryOfRunId: z.string().trim().min(1).max(128).nullable(),
  })
  .strict();

export type PrepareSyncRunContext = z.infer<typeof prepareSyncRunContextSchema>;

type SyncActionBase = {
  actionId: string;
  actionIndex: number;
  candidateKey: string;
  sourceVariantIndexes: number[];
  status: 'pending';
  error: null;
};

export type SyncFieldUpdateAction = SyncActionBase & {
  actionType: 'field-update';
  destination: PlannedFieldUpdate['destination'];
  field: PlannedFieldUpdate['field'];
  actionSnapshot: PlannedFieldUpdate;
};

export type SyncProductCreateAction = SyncActionBase & {
  actionType: 'product-create';
  destination: null;
  field: null;
  actionSnapshot: ChangePlan['creations'][number];
};

export type PreparedSyncAction =
  SyncFieldUpdateAction | SyncProductCreateAction;

export type PreparedSyncRun = {
  runId: string;
  planId: string;
  approvalId: string;
  planFingerprint: string;
  initiatedByUserId: string;
  retryOfRunId: string | null;
  preparedAt: string;
  startedAt: null;
  completedAt: null;
  status: 'prepared';
  actions: PreparedSyncAction[];
  summary: {
    totalActions: number;
    pendingActions: number;
    succeededActions: 0;
    blockedActions: 0;
    failedActions: 0;
  };
};

export class SyncRunPreparationError extends Error {
  readonly code:
    | 'APPROVAL_MISMATCH'
    | 'EMPTY_CHANGE_PLAN'
    | 'RETRY_RELATION_MISMATCH'
    | 'RETRY_SOURCE_NOT_FINISHED'
    | 'RETRY_SOURCE_HAS_NO_RETRYABLE_ACTIONS';

  constructor(code: SyncRunPreparationError['code'], message: string) {
    super(message);
    this.name = 'SyncRunPreparationError';
    this.code = code;
  }
}

export type RetrySourceRun = {
  runId: string;
  status: 'prepared' | 'running' | 'completed' | 'partially-failed' | 'failed';
  actions: Array<{
    actionIndex: number;
    status: 'pending' | 'succeeded' | 'blocked' | 'failed';
  }>;
};

function actionId(runId: string, index: number): string {
  return `${runId}:action:${index}`;
}

export function prepareSyncRun(
  plan: ChangePlan,
  approval: ChangePlanApproval,
  contextInput: unknown,
): PreparedSyncRun {
  const context = prepareSyncRunContextSchema.parse(contextInput);
  if (!approvalMatchesPlan(approval, plan)) {
    throw new SyncRunPreparationError(
      'APPROVAL_MISMATCH',
      'Synkroniseringskørslen kræver en godkendelse af præcis denne plan.',
    );
  }

  const actions: PreparedSyncAction[] = [
    ...plan.updates.map((update, index): SyncFieldUpdateAction => ({
      actionId: actionId(context.runId, index),
      actionIndex: index,
      actionType: 'field-update',
      candidateKey: update.candidateKey,
      sourceVariantIndexes: [update.sourceVariantIndex],
      destination: structuredClone(update.destination),
      field: update.field,
      status: 'pending',
      error: null,
      actionSnapshot: structuredClone(update),
    })),
    ...plan.creations.map(
      (creation, creationIndex): SyncProductCreateAction => {
        const index = plan.updates.length + creationIndex;
        return {
          actionId: actionId(context.runId, index),
          actionIndex: index,
          actionType: 'product-create',
          candidateKey: creation.candidateKey,
          sourceVariantIndexes: [...creation.sourceVariantIndexes],
          destination: null,
          field: null,
          status: 'pending',
          error: null,
          actionSnapshot: structuredClone(creation),
        };
      },
    ),
  ];

  if (actions.length === 0) {
    throw new SyncRunPreparationError(
      'EMPTY_CHANGE_PLAN',
      'En synkroniseringskørsel skal indeholde mindst én planlagt handling.',
    );
  }

  return {
    runId: context.runId,
    planId: plan.planId,
    approvalId: approval.approvalId,
    planFingerprint: approval.planFingerprint,
    initiatedByUserId: context.initiatedByUserId,
    retryOfRunId: context.retryOfRunId,
    preparedAt: new Date(context.preparedAt).toISOString(),
    startedAt: null,
    completedAt: null,
    status: 'prepared',
    actions,
    summary: {
      totalActions: actions.length,
      pendingActions: actions.length,
      succeededActions: 0,
      blockedActions: 0,
      failedActions: 0,
    },
  };
}

export function prepareSelectiveRetrySyncRun(
  plan: ChangePlan,
  approval: ChangePlanApproval,
  retrySource: RetrySourceRun,
  contextInput: unknown,
): PreparedSyncRun {
  const context = prepareSyncRunContextSchema.parse(contextInput);
  if (context.retryOfRunId !== retrySource.runId) {
    throw new SyncRunPreparationError(
      'RETRY_RELATION_MISMATCH',
      'Retry-kørslen skal referere til den kørsel, som resultaterne kommer fra.',
    );
  }
  if (!['partially-failed', 'failed'].includes(retrySource.status)) {
    throw new SyncRunPreparationError(
      'RETRY_SOURCE_NOT_FINISHED',
      'Kun en afsluttet fejlet eller delvist fejlet kørsel kan genforsøges.',
    );
  }

  const retryableIndexes = new Set(
    retrySource.actions
      .filter(({ status }) => status === 'failed' || status === 'blocked')
      .map(({ actionIndex }) => actionIndex),
  );
  const completeRun = prepareSyncRun(plan, approval, context);
  const actions = completeRun.actions
    .filter(({ actionIndex }) => retryableIndexes.has(actionIndex))
    .map((action, actionIndex): PreparedSyncAction => ({
      ...structuredClone(action),
      actionId: actionId(context.runId, actionIndex),
      actionIndex,
    }));

  if (actions.length === 0) {
    throw new SyncRunPreparationError(
      'RETRY_SOURCE_HAS_NO_RETRYABLE_ACTIONS',
      'Den oprindelige kørsel indeholder ingen fejlede eller blokerede handlinger.',
    );
  }

  return {
    ...completeRun,
    actions,
    summary: {
      totalActions: actions.length,
      pendingActions: actions.length,
      succeededActions: 0,
      blockedActions: 0,
      failedActions: 0,
    },
  };
}

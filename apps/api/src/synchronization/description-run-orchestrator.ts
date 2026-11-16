import type { Kysely } from 'kysely';
import {
  approvalMatchesPlan,
  approveChangePlan,
  type ChangePlanApproval,
} from '../planning/change-plan-approval.js';
import type { ChangePlan } from '../planning/change-plan.js';
import {
  DescriptionUpdateExecutionError,
  executeApprovedDescriptionUpdate,
  type DescriptionUpdateExecutionResult,
} from '../adapters/prestashop/description-update-executor.js';
import type { PrestaShopConnection } from '../adapters/prestashop/client.js';
import { PrestaShopRequestError } from '../adapters/prestashop/request.js';
import {
  findChangePlan,
  findChangePlanApproval,
  parseStoredJson,
} from '../db/change-plan-repository.js';
import type { DB } from '../db/generated.js';
import {
  completeStoredSyncRun,
  recordStoredSyncActionResult,
  startStoredSyncRun,
  type StoredSyncRunProgress,
} from '../db/sync-run-lifecycle-repository.js';

type TerminalActionResult = {
  status: 'succeeded' | 'blocked' | 'failed';
  error: { code: string; message: string } | null;
};

export type DescriptionRunContext = {
  plan: ChangePlan;
  approval: ChangePlanApproval;
  actionId: string;
  runStatus: 'prepared' | 'running';
  actionStatus: 'pending' | 'succeeded' | 'blocked' | 'failed';
};

export type DescriptionRunDependencies = {
  loadContext: (runId: string) => Promise<DescriptionRunContext>;
  startRun: (runId: string, startedAt: string) => Promise<void>;
  executeUpdate: (input: {
    plan: ChangePlan;
    approval: ChangePlanApproval;
    checkedAt: string;
  }) => Promise<DescriptionUpdateExecutionResult>;
  recordResult: (input: {
    runId: string;
    actionId: string;
    result: TerminalActionResult;
    startedAt: string;
    completedAt: string;
  }) => Promise<void>;
  completeRun: (
    runId: string,
    completedAt: string,
  ) => Promise<StoredSyncRunProgress>;
  now: () => string;
};

export class DescriptionRunOrchestrationError extends Error {
  readonly code = 'DESCRIPTION_RUN_CONTEXT_INVALID';

  constructor(message: string) {
    super(message);
    this.name = 'DescriptionRunOrchestrationError';
  }
}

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

function classifyExecutionError(error: unknown): TerminalActionResult {
  if (error instanceof PrestaShopRequestError) {
    return {
      status: 'failed',
      error: {
        code: `PRESTASHOP_${error.kind.toUpperCase()}`,
        message: error.message,
      },
    };
  }
  if (error instanceof DescriptionUpdateExecutionError) {
    return {
      status: 'failed',
      error: { code: error.code, message: error.message },
    };
  }
  return {
    status: 'failed',
    error: {
      code: 'UNEXPECTED_EXECUTION_ERROR',
      message: 'Beskrivelsesændringen kunne ikke gennemføres.',
    },
  };
}

export async function orchestrateDescriptionRun(
  runId: string,
  dependencies: DescriptionRunDependencies,
): Promise<StoredSyncRunProgress> {
  const context = await dependencies.loadContext(runId);
  const runStartedAt = dependencies.now();
  if (context.runStatus === 'prepared') {
    await dependencies.startRun(runId, runStartedAt);
  }
  if (context.actionStatus !== 'pending') {
    return dependencies.completeRun(runId, dependencies.now());
  }
  const actionStartedAt = dependencies.now();
  let result: TerminalActionResult;
  try {
    const execution = await dependencies.executeUpdate({
      plan: context.plan,
      approval: context.approval,
      checkedAt: actionStartedAt,
    });
    result =
      execution.status === 'succeeded'
        ? { status: 'succeeded', error: null }
        : {
            status: 'blocked',
            error: { code: execution.code, message: execution.message },
          };
  } catch (error) {
    result = classifyExecutionError(error);
  }
  const actionCompletedAt = dependencies.now();
  await dependencies.recordResult({
    runId,
    actionId: context.actionId,
    result,
    startedAt: actionStartedAt,
    completedAt: actionCompletedAt,
  });
  return dependencies.completeRun(runId, dependencies.now());
}

export async function executeStoredDescriptionRun(input: {
  database: Kysely<DB>;
  connection: PrestaShopConnection;
  runId: string;
  actorUserId: string;
  fetchImplementation?: typeof fetch;
  now?: () => string;
}): Promise<StoredSyncRunProgress> {
  const now = input.now ?? (() => new Date().toISOString());
  const [run, actions] = await Promise.all([
    input.database
      .selectFrom('sync_runs')
      .selectAll()
      .where('id', '=', input.runId)
      .executeTakeFirst(),
    input.database
      .selectFrom('sync_run_actions')
      .selectAll()
      .where('run_id', '=', input.runId)
      .orderBy('action_index')
      .execute(),
  ]);
  if (
    !run ||
    !['prepared', 'running'].includes(run.status) ||
    (run.status === 'running' &&
      run.started_by_user_id !== input.actorUserId) ||
    actions.length === 0 ||
    actions.some(
      (action) =>
        action.action_type !== 'field-update' ||
        !['pending', 'succeeded', 'blocked', 'failed'].includes(action.status),
    ) ||
    (run.status === 'prepared' &&
      actions.some((action) => action.status !== 'pending'))
  ) {
    throw new DescriptionRunOrchestrationError(
      'Kørslen skal være forberedt eller kørende med godkendte feltændringer.',
    );
  }

  const [plan, approval] = await Promise.all([
    findChangePlan(input.database, run.plan_id),
    findChangePlanApproval(input.database, run.plan_id),
  ]);
  if (
    !plan ||
    !approval ||
    approval.approvalId !== run.approval_id ||
    approval.planFingerprint !== run.plan_fingerprint ||
    !approvalMatchesPlan(approval, plan) ||
    plan.creations.length !== 0 ||
    actions.length !== plan.updates.length ||
    actions.some(
      (action, index) =>
        action.action_index !== index ||
        !valuesEqual(parseStoredJson(action.action_json), plan.updates[index]),
    )
  ) {
    throw new DescriptionRunOrchestrationError(
      'Kørslens gemte handlinger, plan og godkendelse stemmer ikke overens.',
    );
  }

  if (run.status === 'prepared') {
    await startStoredSyncRun(input.database, input.runId, {
      startedAt: now(),
      actorUserId: input.actorUserId,
    });
  }

  for (const [index, action] of actions.entries()) {
    if (action.status !== 'pending') continue;
    const update = plan.updates[index]!;
    const scopedPlan: ChangePlan = {
      ...structuredClone(plan),
      updates: [structuredClone(update)],
      creations: [],
    };
    const scopedApproval = approveChangePlan(
      scopedPlan,
      { confirmed: true, note: approval.note },
      {
        approvalId: approval.approvalId,
        actorUserId: approval.actorUserId,
        approvedAt: approval.approvedAt,
      },
    );
    const startedAt = now();
    let result: TerminalActionResult;
    try {
      const execution = await executeApprovedDescriptionUpdate({
        connection: input.connection,
        plan: scopedPlan,
        approval: scopedApproval,
        checkedAt: startedAt,
        ...(input.fetchImplementation
          ? { fetchImplementation: input.fetchImplementation }
          : {}),
      });
      result =
        execution.status === 'succeeded'
          ? { status: 'succeeded', error: null }
          : {
              status: 'blocked',
              error: { code: execution.code, message: execution.message },
            };
    } catch (error) {
      result = classifyExecutionError(error);
    }
    await recordStoredSyncActionResult(
      input.database,
      input.runId,
      { actionId: action.id, status: result.status, error: result.error },
      { startedAt, completedAt: now() },
    );
  }

  return completeStoredSyncRun(input.database, input.runId, {
    completedAt: now(),
  });
}

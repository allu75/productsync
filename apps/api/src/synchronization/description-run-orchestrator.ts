import type { Kysely } from 'kysely';
import type { ChangePlanApproval } from '../planning/change-plan-approval.js';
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
  return orchestrateDescriptionRun(input.runId, {
    now,
    loadContext: async (runId) => {
      const [run, actions] = await Promise.all([
        input.database
          .selectFrom('sync_runs')
          .selectAll()
          .where('id', '=', runId)
          .executeTakeFirst(),
        input.database
          .selectFrom('sync_run_actions')
          .selectAll()
          .where('run_id', '=', runId)
          .orderBy('action_index')
          .execute(),
      ]);
      if (
        !run ||
        !['prepared', 'running'].includes(run.status) ||
        (run.status === 'running' &&
          run.started_by_user_id !== input.actorUserId) ||
        actions.length !== 1 ||
        actions[0]?.action_type !== 'field-update' ||
        !['pending', 'succeeded', 'blocked', 'failed'].includes(
          actions[0].status,
        ) ||
        (run.status === 'prepared' && actions[0].status !== 'pending')
      ) {
        throw new DescriptionRunOrchestrationError(
          'Kørslen skal være forberedt eller kørende med præcis én ventende feltændring.',
        );
      }
      const [plan, approval] = await Promise.all([
        findChangePlan(input.database, run.plan_id),
        findChangePlanApproval(input.database, run.plan_id),
      ]);
      const actionSnapshot = parseStoredJson(actions[0].action_json);
      if (
        !plan ||
        !approval ||
        approval.approvalId !== run.approval_id ||
        approval.planFingerprint !== run.plan_fingerprint ||
        plan.updates.length !== 1 ||
        !valuesEqual(actionSnapshot, plan.updates[0])
      ) {
        throw new DescriptionRunOrchestrationError(
          'Kørslens gemte handling, plan og godkendelse stemmer ikke overens.',
        );
      }
      return {
        plan,
        approval,
        actionId: actions[0].id,
        runStatus: run.status as 'prepared' | 'running',
        actionStatus: actions[0].status as
          'pending' | 'succeeded' | 'blocked' | 'failed',
      };
    },
    startRun: async (runId, startedAt) => {
      await startStoredSyncRun(input.database, runId, {
        startedAt,
        actorUserId: input.actorUserId,
      });
    },
    executeUpdate: (executionInput) =>
      executeApprovedDescriptionUpdate({
        connection: input.connection,
        ...executionInput,
        ...(input.fetchImplementation
          ? { fetchImplementation: input.fetchImplementation }
          : {}),
      }),
    recordResult: async (resultInput) => {
      await recordStoredSyncActionResult(
        input.database,
        resultInput.runId,
        {
          actionId: resultInput.actionId,
          status: resultInput.result.status,
          error: resultInput.result.error,
        },
        {
          startedAt: resultInput.startedAt,
          completedAt: resultInput.completedAt,
        },
      );
    },
    completeRun: (runId, completedAt) =>
      completeStoredSyncRun(input.database, runId, { completedAt }),
  });
}

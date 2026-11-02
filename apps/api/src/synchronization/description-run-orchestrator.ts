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
} from '../db/change-plan-repository.js';
import type { DB } from '../db/generated.js';
import {
  completeStoredSyncRun,
  recordStoredSyncActionResult,
  startStoredSyncRun,
  type StoredSyncRunProgress,
} from '../db/sync-run-lifecycle-repository.js';
import { findPreparedSyncRun } from '../db/sync-run-repository.js';

type TerminalActionResult = {
  status: 'succeeded' | 'blocked' | 'failed';
  error: { code: string; message: string } | null;
};

export type DescriptionRunContext = {
  plan: ChangePlan;
  approval: ChangePlanApproval;
  actionId: string;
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
  await dependencies.startRun(runId, runStartedAt);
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
  fetchImplementation?: typeof fetch;
  now?: () => string;
}): Promise<StoredSyncRunProgress> {
  const now = input.now ?? (() => new Date().toISOString());
  return orchestrateDescriptionRun(input.runId, {
    now,
    loadContext: async (runId) => {
      const prepared = await findPreparedSyncRun(input.database, runId);
      if (
        !prepared ||
        prepared.actions.length !== 1 ||
        prepared.actions[0]?.actionType !== 'field-update'
      ) {
        throw new DescriptionRunOrchestrationError(
          'Kørslen skal være forberedt med præcis én feltændring.',
        );
      }
      const [plan, approval] = await Promise.all([
        findChangePlan(input.database, prepared.planId),
        findChangePlanApproval(input.database, prepared.planId),
      ]);
      if (!plan || !approval) {
        throw new DescriptionRunOrchestrationError(
          'Kørslens gemte plan og godkendelse kunne ikke indlæses.',
        );
      }
      return { plan, approval, actionId: prepared.actions[0].actionId };
    },
    startRun: async (runId, startedAt) => {
      await startStoredSyncRun(input.database, runId, { startedAt });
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

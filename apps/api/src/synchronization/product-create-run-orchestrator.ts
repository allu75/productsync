import type { Kysely } from 'kysely';
import type { PrestaShopConnection } from '../adapters/prestashop/client.js';
import {
  createProductCreateOperations,
  executeApprovedProductCreation,
  ProductCreateExecutionError,
  type ProductCreateOperations,
} from '../adapters/prestashop/product-create-executor.js';
import { PrestaShopRequestError } from '../adapters/prestashop/request.js';
import { listVariantOptionLookup } from '../adapters/prestashop/variants.js';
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
import type { ChangePlanApproval } from '../planning/change-plan-approval.js';
import type { ChangePlan } from '../planning/change-plan.js';

type TerminalResult = {
  status: 'succeeded' | 'blocked' | 'failed';
  error: { code: string; message: string } | null;
};

export class ProductCreateRunOrchestrationError extends Error {
  readonly code = 'PRODUCT_CREATE_RUN_CONTEXT_INVALID';

  constructor(message: string) {
    super(message);
    this.name = 'ProductCreateRunOrchestrationError';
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

function classify(error: unknown): TerminalResult {
  if (error instanceof ProductCreateExecutionError) {
    return {
      status:
        error.code === 'OPTION_VALUE_NOT_FOUND' ||
        error.code === 'DUPLICATE_PRODUCT_REFERENCE' ||
        error.code === 'APPROVAL_MISMATCH'
          ? 'blocked'
          : 'failed',
      error: { code: error.code, message: error.message },
    };
  }
  if (error instanceof PrestaShopRequestError) {
    return {
      status: 'failed',
      error: {
        code: `PRESTASHOP_${error.kind.toUpperCase()}`,
        message: error.message,
      },
    };
  }
  return {
    status: 'failed',
    error: {
      code: 'UNEXPECTED_EXECUTION_ERROR',
      message: 'Produktoprettelsen kunne ikke gennemføres.',
    },
  };
}

export async function executeStoredProductCreateRun(input: {
  database: Kysely<DB>;
  connection: PrestaShopConnection;
  weightUnit: 'kg' | 'g';
  runId: string;
  actorUserId: string;
  fetchImplementation?: typeof fetch;
  now?: () => string;
  operations?: ProductCreateOperations;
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
    actions.length !== 1 ||
    actions[0]?.action_type !== 'product-create' ||
    !['pending', 'succeeded', 'blocked', 'failed'].includes(
      actions[0].status,
    ) ||
    (run.status === 'prepared' && actions[0].status !== 'pending')
  ) {
    throw new ProductCreateRunOrchestrationError(
      'Kørslen skal være forberedt eller kørende med præcis én produktoprettelse.',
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
    plan.updates.length !== 0 ||
    plan.creations.length !== 1 ||
    !valuesEqual(parseStoredJson(actions[0].action_json), plan.creations[0])
  ) {
    throw new ProductCreateRunOrchestrationError(
      'Kørslens gemte produktoprettelse, plan og godkendelse stemmer ikke overens.',
    );
  }

  if (run.status === 'prepared') {
    await startStoredSyncRun(input.database, input.runId, {
      startedAt: now(),
      actorUserId: input.actorUserId,
    });
  }
  if (actions[0].status !== 'pending') {
    return completeStoredSyncRun(input.database, input.runId, {
      completedAt: now(),
    });
  }

  const actionStartedAt = now();
  let result: TerminalResult;
  try {
    const operations =
      input.operations ??
      createProductCreateOperations({
        connection: input.connection,
        weightUnit: input.weightUnit,
        optionLookup: () =>
          listVariantOptionLookup(
            input.connection,
            input.fetchImplementation ?? fetch,
          ),
        ...(input.fetchImplementation
          ? { fetchImplementation: input.fetchImplementation }
          : {}),
      });
    await executeApprovedProductCreation({
      plan: plan as ChangePlan,
      approval: approval as ChangePlanApproval,
      operations,
    });
    result = { status: 'succeeded', error: null };
  } catch (error) {
    result = classify(error);
  }
  await recordStoredSyncActionResult(
    input.database,
    input.runId,
    { actionId: actions[0].id, ...result },
    { startedAt: actionStartedAt, completedAt: now() },
  );
  return completeStoredSyncRun(input.database, input.runId, {
    completedAt: now(),
  });
}

import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import type { ChangePlan } from '../planning/change-plan.js';
import type {
  StoredSyncRunHistoryItem,
  StoredSyncRunProgress,
} from '../db/sync-run-lifecycle-repository.js';
import type { ApprovedChangePlanSummary } from '../db/change-plan-repository.js';
import type { PreparedSyncRun } from '../synchronization/sync-run.js';

const identifierSchema = z.string().trim().min(1).max(128);
const executeCommandSchema = z.object({ confirm: z.literal(true) }).strict();
const prepareCommandSchema = z
  .object({
    confirm: z.literal(true),
    requestId: z.uuid(),
  })
  .strict();

export type AuthenticatedActor = {
  userId: string;
  role: 'admin' | 'operator';
};

export type SynchronizationApiDependencies = {
  listApprovedPlans: (
    actorUserId: string,
  ) => Promise<ApprovedChangePlanSummary[]>;
  listRuns: (actorUserId: string) => Promise<StoredSyncRunHistoryItem[]>;
  findPlan: (planId: string) => Promise<ChangePlan | null>;
  prepareRun: (
    planId: string,
    actorUserId: string,
    requestId: string,
  ) => Promise<PreparedSyncRun | null>;
  prepareRetry: (
    sourceRunId: string,
    actorUserId: string,
    requestId: string,
  ) => Promise<PreparedSyncRun | null>;
  findRun: (runId: string) => Promise<StoredSyncRunProgress | null>;
  executeRun: (
    runId: string,
    actorUserId: string,
  ) => Promise<StoredSyncRunProgress | null>;
};

function actorFrom(response: Parameters<RequestHandler>[1]) {
  return response.locals.actor as AuthenticatedActor | undefined;
}

export function createSynchronizationRouter(
  dependencies: SynchronizationApiDependencies,
): Router {
  const router = Router();

  router.get('/change-plans', async (_request, response) => {
    const actor = actorFrom(response);
    if (!actor) {
      response.status(401).json({ code: 'AUTHENTICATION_REQUIRED' });
      return;
    }
    try {
      const plans = await dependencies.listApprovedPlans(actor.userId);
      response.json({ plans });
    } catch (error) {
      console.error('Approved change plans could not be loaded.', error);
      response.status(500).json({ code: 'CHANGE_PLAN_LIST_FAILED' });
    }
  });

  router.get('/change-plans/:planId', async (request, response) => {
    if (!actorFrom(response)) {
      response.status(401).json({ code: 'AUTHENTICATION_REQUIRED' });
      return;
    }
    const parsedId = identifierSchema.safeParse(request.params.planId);
    if (!parsedId.success) {
      response.status(400).json({ code: 'INVALID_PLAN_ID' });
      return;
    }
    const plan = await dependencies.findPlan(parsedId.data);
    if (!plan) {
      response.status(404).json({ code: 'CHANGE_PLAN_NOT_FOUND' });
      return;
    }
    response.json({ plan });
  });

  router.post('/change-plans/:planId/prepare', async (request, response) => {
    const actor = actorFrom(response);
    if (!actor) {
      response.status(401).json({ code: 'AUTHENTICATION_REQUIRED' });
      return;
    }
    const parsedId = identifierSchema.safeParse(request.params.planId);
    if (!parsedId.success) {
      response.status(400).json({ code: 'INVALID_PLAN_ID' });
      return;
    }
    const command = prepareCommandSchema.safeParse(request.body);
    if (!command.success) {
      response.status(422).json({ code: 'PREPARATION_CONFIRMATION_REQUIRED' });
      return;
    }
    const run = await dependencies.prepareRun(
      parsedId.data,
      actor.userId,
      command.data.requestId,
    );
    if (!run) {
      response.status(404).json({ code: 'APPROVED_CHANGE_PLAN_NOT_FOUND' });
      return;
    }
    response.status(201).json({ run });
  });

  router.get('/sync-runs', async (_request, response) => {
    const actor = actorFrom(response);
    if (!actor) {
      response.status(401).json({ code: 'AUTHENTICATION_REQUIRED' });
      return;
    }
    try {
      const runs = await dependencies.listRuns(actor.userId);
      response.json({ runs });
    } catch (error) {
      console.error('Synchronization history could not be loaded.', error);
      response.status(500).json({ code: 'SYNC_RUN_LIST_FAILED' });
    }
  });

  router.get('/sync-runs/:runId', async (request, response) => {
    if (!actorFrom(response)) {
      response.status(401).json({ code: 'AUTHENTICATION_REQUIRED' });
      return;
    }
    const parsedId = identifierSchema.safeParse(request.params.runId);
    if (!parsedId.success) {
      response.status(400).json({ code: 'INVALID_RUN_ID' });
      return;
    }
    const run = await dependencies.findRun(parsedId.data);
    if (!run) {
      response.status(404).json({ code: 'SYNC_RUN_NOT_FOUND' });
      return;
    }
    response.json({ run });
  });

  router.post('/sync-runs/:runId/retry', async (request, response) => {
    const actor = actorFrom(response);
    if (!actor) {
      response.status(401).json({ code: 'AUTHENTICATION_REQUIRED' });
      return;
    }
    const parsedId = identifierSchema.safeParse(request.params.runId);
    if (!parsedId.success) {
      response.status(400).json({ code: 'INVALID_RUN_ID' });
      return;
    }
    const command = prepareCommandSchema.safeParse(request.body);
    if (!command.success) {
      response.status(422).json({ code: 'RETRY_CONFIRMATION_REQUIRED' });
      return;
    }
    const run = await dependencies.prepareRetry(
      parsedId.data,
      actor.userId,
      command.data.requestId,
    );
    if (!run) {
      response.status(404).json({ code: 'SYNC_RUN_NOT_FOUND' });
      return;
    }
    response.status(201).json({ run });
  });

  router.post('/sync-runs/:runId/execute', async (request, response) => {
    const actor = actorFrom(response);
    if (!actor) {
      response.status(401).json({ code: 'AUTHENTICATION_REQUIRED' });
      return;
    }
    const parsedId = identifierSchema.safeParse(request.params.runId);
    if (!parsedId.success) {
      response.status(400).json({ code: 'INVALID_RUN_ID' });
      return;
    }
    const command = executeCommandSchema.safeParse(request.body);
    if (!command.success) {
      response.status(422).json({ code: 'EXECUTION_CONFIRMATION_REQUIRED' });
      return;
    }
    const run = await dependencies.executeRun(parsedId.data, actor.userId);
    if (!run) {
      response.status(404).json({ code: 'SYNC_RUN_NOT_FOUND' });
      return;
    }
    response.json({ run });
  });

  return router;
}

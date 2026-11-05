import { Router, type Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedUser } from '../auth/auth-service.js';
import { ManualMatchDecisionConflictError } from '../db/manual-match-decision-repository.js';
import {
  manualMatchCommandSchema,
  recordManualMatchDecision,
  variantMatchResultSchema,
  type ManualMatchDecision,
} from '../matching/manual-match-decision.js';

const boundedIdSchema = z.string().trim().min(1).max(128);
const requestSchema = z
  .object({
    decisionId: boundedIdSchema,
    importRunId: boundedIdSchema,
    automaticMatch: variantMatchResultSchema,
    command: manualMatchCommandSchema,
  })
  .strict();
const listQuerySchema = z
  .object({ importRunId: boundedIdSchema })
  .strict();

export type ManualMatchDecisionApiDependencies = {
  findDecision: (decisionId: string) => Promise<ManualMatchDecision | null>;
  saveDecision: (
    decision: ManualMatchDecision,
  ) => Promise<ManualMatchDecision>;
  listLatestDecisions: (
    importRunId: string,
    actorUserId: string,
  ) => Promise<ManualMatchDecision[]>;
  now?: () => Date;
};

function requireAuthenticatedUser(response: Response) {
  const actor = response.locals.authenticatedUser as
    | AuthenticatedUser
    | undefined;
  if (!actor) {
    response.status(401).json({ code: 'AUTHENTICATION_REQUIRED' });
    return null;
  }
  return actor;
}

function sameDecision(
  left: ManualMatchDecision,
  right: ManualMatchDecision,
): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

export function createManualMatchDecisionRouter(
  dependencies: ManualMatchDecisionApiDependencies,
): Router {
  const router = Router();

  router.get('/manual-match-decisions', async (request, response) => {
    const actor = requireAuthenticatedUser(response);
    if (!actor) return;

    const query = listQuerySchema.safeParse(request.query);
    if (!query.success) {
      response.status(422).json({ code: 'INVALID_IMPORT_RUN_REFERENCE' });
      return;
    }

    const decisions = await dependencies.listLatestDecisions(
      query.data.importRunId,
      actor.userId,
    );
    response.json({ decisions });
  });

  router.post('/manual-match-decisions', async (request, response) => {
    const actor = requireAuthenticatedUser(response);
    if (!actor) return;

    const input = requestSchema.safeParse(request.body);
    if (!input.success) {
      response.status(422).json({ code: 'INVALID_MANUAL_MATCH_DECISION' });
      return;
    }

    const existing = await dependencies.findDecision(input.data.decisionId);
    if (existing) {
      const retry = recordManualMatchDecision(
        input.data.automaticMatch,
        input.data.command,
        {
          decisionId: input.data.decisionId,
          importRunId: input.data.importRunId,
          actorUserId: actor.userId,
          decidedAt: existing.decidedAt,
        },
      );
      if (!sameDecision(existing, retry)) {
        response.status(409).json({
          code: 'MANUAL_MATCH_DECISION_CONFLICT',
        });
        return;
      }
      response.json({ decision: existing });
      return;
    }

    const decision = recordManualMatchDecision(
      input.data.automaticMatch,
      input.data.command,
      {
        decisionId: input.data.decisionId,
        importRunId: input.data.importRunId,
        actorUserId: actor.userId,
        decidedAt: (dependencies.now?.() ?? new Date()).toISOString(),
      },
    );

    try {
      const saved = await dependencies.saveDecision(decision);
      response.status(201).json({ decision: saved });
    } catch (error) {
      if (error instanceof ManualMatchDecisionConflictError) {
        response.status(409).json({ code: error.code });
        return;
      }
      throw error;
    }
  });

  return router;
}

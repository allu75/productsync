import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUser } from '../auth/auth-service.js';
import type { ManualMatchDecision } from '../matching/manual-match-decision.js';
import {
  createManualMatchDecisionRouter,
  type ManualMatchDecisionApiDependencies,
} from './manual-match-decision-routes.js';

const servers: Server[] = [];
afterEach(async () => {
  await Promise.all(
    servers.splice(0).map(
      (server) =>
        new Promise<void>((resolve, reject) =>
          server.close((error) => (error ? reject(error) : resolve())),
        ),
    ),
  );
});

const automaticMatch = {
  candidateKey: 'FAMILY-10',
  sourceVariantIndex: 0,
  sourceRecordIndex: 1,
  status: 'unmatched' as const,
  reason: 'NO_IDENTIFIER_MATCH' as const,
  destination: null,
  candidates: [],
  normalizedIdentifiers: {
    ean: '5701234567898',
    sku: 'ITEM-10-BLUE',
    eanValidation: 'valid' as const,
  },
};
const body = {
  decisionId: 'decision-1',
  importRunId: 'import-1',
  automaticMatch,
  command: { action: 'create-new' as const, destination: null, note: null },
};
const actor: AuthenticatedUser = {
  userId: 'user-1',
  email: 'employee@example.com',
  role: 'operator',
};

async function startApi(options: {
  actor?: AuthenticatedUser;
  existing?: ManualMatchDecision | null;
  listed?: ManualMatchDecision[];
} = {}) {
  const saveDecision = vi.fn(async (decision: ManualMatchDecision) => decision);
  const dependencies: ManualMatchDecisionApiDependencies = {
    findDecision: vi.fn(async () => options.existing ?? null),
    saveDecision,
    listLatestDecisions: vi.fn(async () => options.listed ?? []),
    now: () => new Date('2026-11-04T12:00:00.000Z'),
  };
  const app = express();
  app.use(express.json());
  if (options.actor) {
    app.use((_request, response, next) => {
      response.locals.authenticatedUser = options.actor;
      next();
    });
  }
  app.use('/api', createManualMatchDecisionRouter(dependencies));
  const server = app.listen(0, '127.0.0.1');
  servers.push(server);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const { port } = server.address() as AddressInfo;
  return { baseUrl: `http://127.0.0.1:${port}`, saveDecision };
}

async function getDecisions(baseUrl: string, importRunId = 'import-1') {
  return fetch(
    `${baseUrl}/api/manual-match-decisions?importRunId=${encodeURIComponent(importRunId)}`,
  );
}

async function postDecision(baseUrl: string, requestBody: unknown) {
  return fetch(`${baseUrl}/api/manual-match-decisions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(requestBody),
  });
}

describe('manual match decision API', () => {
  it('requires an authenticated session when decisions are read', async () => {
    const { baseUrl } = await startApi();
    const response = await getDecisions(baseUrl);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'AUTHENTICATION_REQUIRED' });
  });

  it('returns the authenticated user\'s latest decisions for an import', async () => {
    const stored: ManualMatchDecision = {
      decisionId: 'decision-1', importRunId: 'import-1',
      candidateKey: 'FAMILY-10', sourceVariantIndex: 0, sourceRecordIndex: 1,
      actorUserId: 'user-1', decidedAt: '2026-11-04T11:00:00.000Z',
      action: 'create-new', destination: null, note: null,
      automaticMatchSnapshot: automaticMatch,
    };
    const { baseUrl } = await startApi({ actor, listed: [stored] });
    const response = await getDecisions(baseUrl);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ decisions: [stored] });
  });

  it('rejects a missing import reference', async () => {
    const { baseUrl } = await startApi({ actor });
    const response = await fetch(`${baseUrl}/api/manual-match-decisions`);
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({
      code: 'INVALID_IMPORT_RUN_REFERENCE',
    });
  });

  it('requires an authenticated session', async () => {
    const { baseUrl, saveDecision } = await startApi();
    const response = await postDecision(baseUrl, body);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'AUTHENTICATION_REQUIRED' });
    expect(saveDecision).not.toHaveBeenCalled();
  });

  it('rejects malformed decisions without saving', async () => {
    const { baseUrl, saveDecision } = await startApi({ actor });
    const response = await postDecision(baseUrl, { ...body, extra: true });
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({
      code: 'INVALID_MANUAL_MATCH_DECISION',
    });
    expect(saveDecision).not.toHaveBeenCalled();
  });

  it('records the authenticated user and server time', async () => {
    const { baseUrl, saveDecision } = await startApi({ actor });
    const response = await postDecision(baseUrl, body);
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      decision: {
        decisionId: 'decision-1',
        importRunId: 'import-1',
        actorUserId: 'user-1',
        decidedAt: '2026-11-04T12:00:00.000Z',
        action: 'create-new',
      },
    });
    expect(saveDecision).toHaveBeenCalledOnce();
  });

  it('returns the stored decision for an identical retry', async () => {
    const stored: ManualMatchDecision = {
      decisionId: 'decision-1', importRunId: 'import-1',
      candidateKey: 'FAMILY-10', sourceVariantIndex: 0, sourceRecordIndex: 1,
      actorUserId: 'user-1', decidedAt: '2026-11-04T11:00:00.000Z',
      action: 'create-new', destination: null, note: null,
      automaticMatchSnapshot: automaticMatch,
    };
    const { baseUrl, saveDecision } = await startApi({ actor, existing: stored });
    const response = await postDecision(baseUrl, body);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ decision: stored });
    expect(saveDecision).not.toHaveBeenCalled();
  });

  it('rejects reuse of an existing id for a different choice', async () => {
    const stored: ManualMatchDecision = {
      decisionId: 'decision-1', importRunId: 'import-1',
      candidateKey: 'FAMILY-10', sourceVariantIndex: 0, sourceRecordIndex: 1,
      actorUserId: 'user-1', decidedAt: '2026-11-04T11:00:00.000Z',
      action: 'ignore', destination: null, note: null,
      automaticMatchSnapshot: automaticMatch,
    };
    const { baseUrl, saveDecision } = await startApi({ actor, existing: stored });
    const response = await postDecision(baseUrl, body);
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      code: 'MANUAL_MATCH_DECISION_CONFLICT',
    });
    expect(saveDecision).not.toHaveBeenCalled();
  });
});

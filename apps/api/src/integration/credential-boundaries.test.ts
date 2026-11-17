import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { RequestHandler } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import { requestPrestaShop } from '../adapters/prestashop/request.js';
import type { SynchronizationApiDependencies } from '../api/synchronization-routes.js';
import { createSessionToken } from '../auth/session-token.js';
import type { ChangePlanApproval } from '../planning/change-plan-approval.js';
import type { ChangePlan } from '../planning/change-plan.js';
import {
  orchestrateDescriptionRun,
  type DescriptionRunDependencies,
} from '../synchronization/description-run-orchestrator.js';

const servers: Server[] = [];

afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(
    servers
      .splice(0)
      .map(
        (server) =>
          new Promise<void>((resolve, reject) =>
            server.close((error) => (error ? reject(error) : resolve())),
          ),
      ),
  );
});

describe('credential boundaries', () => {
  it('keeps passwords, API keys and session tokens out of HTTP errors, logs and audit data', async () => {
    const password = 'TEST_PASSWORD_MUST_NOT_LEAK';
    const apiKey = 'TEST_API_KEY_MUST_NOT_LEAK';
    const session = createSessionToken();
    const secrets = [password, apiKey, session.token];
    const capturedLogs: unknown[][] = [];
    for (const method of ['log', 'warn', 'error'] as const) {
      vi.spyOn(console, method).mockImplementation((...entries: unknown[]) => {
        capturedLogs.push(entries);
      });
    }

    const synchronization = {
      listApprovedPlans: vi.fn().mockResolvedValue([]),
      listRuns: vi.fn().mockResolvedValue([]),
      findPlan: vi
        .fn()
        .mockRejectedValue(new Error(`Database login failed: ${password}`)),
      prepareRun: vi.fn(),
      prepareRetry: vi.fn(),
      findRun: vi.fn(),
      executeRun: vi.fn(),
    } as unknown as SynchronizationApiDependencies;
    const authentication: RequestHandler = (_request, response, next) => {
      response.locals.actor = { userId: 'admin-1', role: 'admin' };
      next();
    };
    const server = createApp({ synchronization, authentication }).listen(
      0,
      '127.0.0.1',
    );
    servers.push(server);
    await new Promise<void>((resolve) => server.once('listening', resolve));
    const { port } = server.address() as AddressInfo;
    const response = await fetch(
      `http://127.0.0.1:${port}/api/change-plans/plan-1`,
      { headers: { Cookie: `productsync_session=${session.token}` } },
    );
    const responseBody = await response.text();

    expect(response.status).toBe(500);
    expect(JSON.parse(responseBody)).toEqual({
      code: 'INTERNAL_SERVER_ERROR',
    });

    let requestError: unknown;
    try {
      await requestPrestaShop(
        { baseUrl: 'http://prestashop.test', apiKey },
        new URL('http://prestashop.test/api/products'),
        {},
        vi
          .fn<typeof fetch>()
          .mockRejectedValue(new Error(`Socket failed for key ${apiKey}`)),
      );
    } catch (error) {
      requestError = error;
    }
    expect(requestError).toMatchObject({
      kind: 'network',
      message: 'PrestaShop kunne ikke nås på netværket.',
    });

    const rawExecutionError = new Error(
      `Unexpected failure with ${password}, ${apiKey} and ${session.token}`,
    );
    const recordResult = vi.fn().mockResolvedValue(undefined);
    const dependencies = {
      loadContext: vi.fn().mockResolvedValue({
        plan: { planId: 'plan-1' } as ChangePlan,
        approval: { approvalId: 'approval-1' } as ChangePlanApproval,
        actionId: 'run-1:action:0',
        runStatus: 'prepared',
        actionStatus: 'pending',
      }),
      startRun: vi.fn().mockResolvedValue(undefined),
      executeUpdate: vi.fn().mockRejectedValue(rawExecutionError),
      recordResult,
      completeRun: vi.fn().mockResolvedValue({
        runId: 'run-1',
        status: 'failed',
        startedAt: '2026-11-16T12:00:00.000Z',
        completedAt: '2026-11-16T12:00:03.000Z',
        summary: {
          totalActions: 1,
          pendingActions: 0,
          succeededActions: 0,
          blockedActions: 0,
          failedActions: 1,
        },
      }),
      now: vi
        .fn()
        .mockReturnValueOnce('2026-11-16T12:00:00.000Z')
        .mockReturnValueOnce('2026-11-16T12:00:01.000Z')
        .mockReturnValueOnce('2026-11-16T12:00:02.000Z')
        .mockReturnValueOnce('2026-11-16T12:00:03.000Z'),
    } satisfies DescriptionRunDependencies;

    await orchestrateDescriptionRun('run-1', dependencies);
    expect(recordResult).toHaveBeenCalledWith(
      expect.objectContaining({
        result: {
          status: 'failed',
          error: {
            code: 'UNEXPECTED_EXECUTION_ERROR',
            message: 'Beskrivelsesændringen kunne ikke gennemføres.',
          },
        },
      }),
    );

    const exposedEvidence = JSON.stringify({
      responseBody,
      requestError:
        requestError instanceof Error ? requestError.message : requestError,
      auditInput: recordResult.mock.calls,
      logs: capturedLogs,
    });
    for (const secret of secrets) {
      expect(exposedEvidence).not.toContain(secret);
    }
    expect(exposedEvidence).not.toContain(session.tokenHash);
  });
});

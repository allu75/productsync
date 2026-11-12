import { describe, expect, it } from 'vitest';
import type { PreparedSyncRun } from './sync-run.js';
import {
  completeSyncRun,
  recordSyncActionResult,
  startSyncRun,
  SyncRunLifecycleError,
} from './sync-run-lifecycle.js';

function prepared(): PreparedSyncRun {
  const actions = [0, 1].map((actionIndex) => ({
    actionId: `run-1:action:${actionIndex}`,
    actionIndex,
    actionType: 'field-update' as const,
    candidateKey: `candidate-${actionIndex}`,
    sourceVariantIndexes: [actionIndex],
    destination: { productId: 20 + actionIndex, variantId: null },
    field: 'description' as const,
    status: 'pending' as const,
    error: null,
    actionSnapshot: {
      candidateKey: `candidate-${actionIndex}`,
      sourceVariantIndex: actionIndex,
      destination: { productId: 20 + actionIndex, variantId: null },
      field: 'description' as const,
      expectedExistingValue: 'Gammel',
      newValue: 'Ny',
      decisionId: `decision-${actionIndex}`,
    },
  }));
  return {
    runId: 'run-1',
    planId: 'plan-1',
    approvalId: 'approval-1',
    planFingerprint: 'a'.repeat(64),
    initiatedByUserId: 'operator-1',
    retryOfRunId: null,
    preparedAt: '2026-11-02T10:00:00.000Z',
    startedAt: null,
    completedAt: null,
    status: 'prepared',
    actions,
    summary: {
      totalActions: 2,
      pendingActions: 2,
      succeededActions: 0,
      blockedActions: 0,
      failedActions: 0,
    },
  };
}

function running() {
  return startSyncRun(prepared(), {
    startedAt: '2026-11-02T10:01:00Z',
    actorUserId: 'admin-1',
  });
}

function result(
  run = running(),
  actionId = 'run-1:action:0',
  status: 'succeeded' | 'blocked' | 'failed' = 'succeeded',
) {
  return recordSyncActionResult(
    run,
    {
      actionId,
      status,
      error:
        status === 'succeeded'
          ? null
          : { code: 'DESTINATION_CHANGED', message: 'Værdien er ændret.' },
    },
    {
      startedAt: '2026-11-02T10:01:01Z',
      completedAt: '2026-11-02T10:01:02Z',
    },
  );
}

describe('synchronization run lifecycle', () => {
  it('starts a prepared run without changing its actions', () => {
    const run = running();
    expect(run).toEqual(
      expect.objectContaining({
        status: 'running',
        startedAt: '2026-11-02T10:01:00.000Z',
      }),
    );
    expect(run.summary.pendingActions).toBe(2);
  });

  it('rejects a start time before preparation', () => {
    expect(() =>
      startSyncRun(prepared(), {
        startedAt: '2026-11-02T09:59:59Z',
        actorUserId: 'admin-1',
      }),
    ).toThrow(SyncRunLifecycleError);
  });

  it('records a successful action with server-owned times', () => {
    const run = result();
    expect(run.actions[0]).toEqual(
      expect.objectContaining({
        status: 'succeeded',
        error: null,
        startedAt: '2026-11-02T10:01:01.000Z',
        completedAt: '2026-11-02T10:01:02.000Z',
      }),
    );
    expect(run.summary).toEqual(
      expect.objectContaining({ pendingActions: 1, succeededActions: 1 }),
    );
  });

  it('requires an error for blocked and failed actions', () => {
    expect(() =>
      recordSyncActionResult(
        running(),
        { actionId: 'run-1:action:0', status: 'blocked', error: null },
        {
          startedAt: '2026-11-02T10:01:01Z',
          completedAt: '2026-11-02T10:01:02Z',
        },
      ),
    ).toThrow();
  });

  it('rejects an unknown or already finished action', () => {
    expect(() => result(running(), 'missing')).toThrow(SyncRunLifecycleError);
    expect(() => result(result())).toThrow(SyncRunLifecycleError);
  });

  it('cannot complete while actions remain pending', () => {
    expect(() =>
      completeSyncRun(result(), { completedAt: '2026-11-02T10:02:00Z' }),
    ).toThrow(SyncRunLifecycleError);
  });

  it('completes when every action succeeded', () => {
    const run = result(result(), 'run-1:action:1');
    expect(
      completeSyncRun(run, { completedAt: '2026-11-02T10:02:00Z' }).status,
    ).toBe('completed');
  });

  it('reports partial failure when at least one action succeeded', () => {
    const run = result(result(), 'run-1:action:1', 'blocked');
    expect(
      completeSyncRun(run, { completedAt: '2026-11-02T10:02:00Z' }).status,
    ).toBe('partially-failed');
  });

  it('reports failure when no action succeeded', () => {
    const run = result(
      result(running(), 'run-1:action:0', 'failed'),
      'run-1:action:1',
      'blocked',
    );
    expect(
      completeSyncRun(run, { completedAt: '2026-11-02T10:02:00Z' }).status,
    ).toBe('failed');
  });
});

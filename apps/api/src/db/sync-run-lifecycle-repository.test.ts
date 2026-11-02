import { describe, expect, it } from 'vitest';
import {
  deriveCompletedSyncRunStatus,
  SyncRunLifecycleError,
} from '../synchronization/sync-run-lifecycle.js';
import {
  recordSyncActionResultCommandSchema,
  recordSyncActionResultContextSchema,
} from '../synchronization/sync-run-lifecycle.js';

describe('stored synchronization lifecycle contracts', () => {
  it('accepts a successful result without an error', () => {
    expect(
      recordSyncActionResultCommandSchema.parse({
        actionId: 'run:action:0',
        status: 'succeeded',
        error: null,
      }),
    ).toEqual(expect.objectContaining({ status: 'succeeded' }));
  });

  it('rejects a failed result without an error', () => {
    expect(() =>
      recordSyncActionResultCommandSchema.parse({
        actionId: 'run:action:0',
        status: 'failed',
        error: null,
      }),
    ).toThrow();
  });

  it('keeps result times outside the user command', () => {
    expect(() =>
      recordSyncActionResultCommandSchema.parse({
        actionId: 'run:action:0',
        status: 'succeeded',
        error: null,
        completedAt: '2026-11-02T10:00:00Z',
      }),
    ).toThrow();
    expect(
      recordSyncActionResultContextSchema.parse({
        startedAt: '2026-11-02T10:00:00Z',
        completedAt: '2026-11-02T10:00:01Z',
      }),
    ).toBeDefined();
  });

  it('derives completed when every action succeeded', () => {
    expect(
      deriveCompletedSyncRunStatus({
        totalActions: 2,
        pendingActions: 0,
        succeededActions: 2,
        blockedActions: 0,
        failedActions: 0,
      }),
    ).toBe('completed');
  });

  it('derives partial failure from mixed outcomes', () => {
    expect(
      deriveCompletedSyncRunStatus({
        totalActions: 2,
        pendingActions: 0,
        succeededActions: 1,
        blockedActions: 1,
        failedActions: 0,
      }),
    ).toBe('partially-failed');
  });

  it('rejects completion while an action remains pending', () => {
    expect(() =>
      deriveCompletedSyncRunStatus({
        totalActions: 2,
        pendingActions: 1,
        succeededActions: 1,
        blockedActions: 0,
        failedActions: 0,
      }),
    ).toThrow(SyncRunLifecycleError);
  });
});

import { describe, expect, it, vi } from 'vitest';
import { PrestaShopRequestError } from '../adapters/prestashop/request.js';
import type { DescriptionUpdateExecutionResult } from '../adapters/prestashop/description-update-executor.js';
import type { ChangePlanApproval } from '../planning/change-plan-approval.js';
import type { ChangePlan } from '../planning/change-plan.js';
import {
  orchestrateDescriptionRun,
  type DescriptionRunDependencies,
} from './description-run-orchestrator.js';

const plan = { planId: 'plan-1' } as ChangePlan;
const approval = { approvalId: 'approval-1' } as ChangePlanApproval;
const completedProgress = {
  runId: 'run-1',
  status: 'completed' as const,
  startedAt: '2026-11-02T10:00:00.000Z',
  completedAt: '2026-11-02T10:00:03.000Z',
  summary: {
    totalActions: 1,
    pendingActions: 0,
    succeededActions: 1,
    blockedActions: 0,
    failedActions: 0,
  },
};

function dependencies(
  execution: DescriptionUpdateExecutionResult | Error = {
    status: 'succeeded',
  } as DescriptionUpdateExecutionResult,
) {
  const times = [
    '2026-11-02T10:00:00Z',
    '2026-11-02T10:00:01Z',
    '2026-11-02T10:00:02Z',
    '2026-11-02T10:00:03Z',
  ];
  const executeUpdate =
    execution instanceof Error
      ? vi.fn().mockRejectedValue(execution)
      : vi.fn().mockResolvedValue(execution);
  return {
    loadContext: vi.fn().mockResolvedValue({
      plan,
      approval,
      actionId: 'run-1:action:0',
      runStatus: 'prepared',
      actionStatus: 'pending',
    }),
    startRun: vi.fn().mockResolvedValue(undefined),
    executeUpdate,
    recordResult: vi.fn().mockResolvedValue(undefined),
    completeRun: vi.fn().mockResolvedValue(completedProgress),
    now: vi.fn(() => times.shift()!),
  } satisfies DescriptionRunDependencies;
}

describe('description synchronization orchestration', () => {
  it('loads, starts, executes, records success and completes in order', async () => {
    const deps = dependencies();
    await expect(orchestrateDescriptionRun('run-1', deps)).resolves.toEqual(
      completedProgress,
    );
    expect(deps.startRun).toHaveBeenCalledWith('run-1', '2026-11-02T10:00:00Z');
    expect(deps.executeUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ checkedAt: '2026-11-02T10:00:01Z' }),
    );
    expect(deps.recordResult).toHaveBeenCalledWith(
      expect.objectContaining({
        result: { status: 'succeeded', error: null },
        startedAt: '2026-11-02T10:00:01Z',
        completedAt: '2026-11-02T10:00:02Z',
      }),
    );
    expect(deps.completeRun).toHaveBeenCalledWith(
      'run-1',
      '2026-11-02T10:00:03Z',
    );
  });

  it('resumes a running execution without starting it again', async () => {
    const deps = dependencies();
    deps.loadContext.mockResolvedValue({
      plan,
      approval,
      actionId: 'run-1:action:0',
      runStatus: 'running',
      actionStatus: 'pending',
    });
    await orchestrateDescriptionRun('run-1', deps);
    expect(deps.startRun).not.toHaveBeenCalled();
    expect(deps.executeUpdate).toHaveBeenCalledOnce();
    expect(deps.recordResult).toHaveBeenCalledOnce();
  });

  it('records an already applied target as success without requiring a second write', async () => {
    const deps = dependencies({
      status: 'succeeded',
      update: {} as never,
      previousValue: 'Original',
      newValue: 'Ny',
      writePerformed: false,
    });
    deps.loadContext.mockResolvedValue({
      plan,
      approval,
      actionId: 'run-1:action:0',
      runStatus: 'running',
      actionStatus: 'pending',
    });

    await orchestrateDescriptionRun('run-1', deps);

    expect(deps.startRun).not.toHaveBeenCalled();
    expect(deps.executeUpdate).toHaveBeenCalledOnce();
    expect(deps.recordResult).toHaveBeenCalledWith(
      expect.objectContaining({
        result: { status: 'succeeded', error: null },
      }),
    );
    expect(deps.completeRun).toHaveBeenCalledOnce();
  });

  it('finishes a running execution whose action result was already stored', async () => {
    const deps = dependencies();
    deps.loadContext.mockResolvedValue({
      plan,
      approval,
      actionId: 'run-1:action:0',
      runStatus: 'running',
      actionStatus: 'succeeded',
    });
    await orchestrateDescriptionRun('run-1', deps);
    expect(deps.startRun).not.toHaveBeenCalled();
    expect(deps.executeUpdate).not.toHaveBeenCalled();
    expect(deps.recordResult).not.toHaveBeenCalled();
    expect(deps.completeRun).toHaveBeenCalledOnce();
  });

  it('records a freshness block and still completes the run', async () => {
    const deps = dependencies({
      status: 'blocked',
      update: {} as never,
      code: 'DESTINATION_VALUE_CHANGED',
      message: 'Værdien er ændret.',
    });
    await orchestrateDescriptionRun('run-1', deps);
    expect(deps.recordResult).toHaveBeenCalledWith(
      expect.objectContaining({
        result: {
          status: 'blocked',
          error: {
            code: 'DESTINATION_VALUE_CHANGED',
            message: 'Værdien er ændret.',
          },
        },
      }),
    );
    expect(deps.completeRun).toHaveBeenCalledOnce();
  });

  it('classifies a PrestaShop request failure without losing the run result', async () => {
    const deps = dependencies(
      new PrestaShopRequestError(
        'PrestaShop havde en midlertidig serverfejl.',
        'server',
        true,
        503,
      ),
    );
    await orchestrateDescriptionRun('run-1', deps);
    expect(deps.recordResult).toHaveBeenCalledWith(
      expect.objectContaining({
        result: {
          status: 'failed',
          error: {
            code: 'PRESTASHOP_SERVER',
            message: 'PrestaShop havde en midlertidig serverfejl.',
          },
        },
      }),
    );
  });

  it('does not expose an unexpected internal error message', async () => {
    const deps = dependencies(new Error('secret internal detail'));
    await orchestrateDescriptionRun('run-1', deps);
    expect(deps.recordResult).toHaveBeenCalledWith(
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
  });

  it('does not start when loading the stored context fails', async () => {
    const deps = dependencies();
    deps.loadContext.mockRejectedValue(new Error('missing plan'));
    await expect(orchestrateDescriptionRun('run-1', deps)).rejects.toThrow(
      'missing plan',
    );
    expect(deps.startRun).not.toHaveBeenCalled();
    expect(deps.executeUpdate).not.toHaveBeenCalled();
  });
});

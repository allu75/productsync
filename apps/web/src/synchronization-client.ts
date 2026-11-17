export type ApprovedChangePlanSummary = {
  planId: string;
  importRunId: string;
  status: 'ready-for-approval' | 'blocked';
  approvedAt: string;
  note: string | null;
  fieldChanges: number;
  creations: number;
  blockers: number;
};

export type PreparedSynchronization = {
  runId: string;
  planId: string;
  status: 'prepared';
  totalActions: number;
};

export type ExecutedSynchronization = {
  runId: string;
  status: 'completed' | 'partially-failed' | 'failed';
  totalActions: number;
  succeededActions: number;
  blockedActions: number;
  failedActions: number;
};

export type SynchronizationHistoryItem = {
  runId: string;
  planId: string;
  status: 'prepared' | 'running' | 'completed' | 'partially-failed' | 'failed';
  preparedAt: string;
  startedAt: string | null;
  completedAt: string | null;
  retryOfRunId: string | null;
  totalActions: number;
  succeededActions: number;
  blockedActions: number;
  failedActions: number;
};

export class SynchronizationRequestError extends Error {
  constructor(readonly code: 'INVALID_RESPONSE' | 'REQUEST_FAILED') {
    super(code);
    this.name = 'SynchronizationRequestError';
  }
}

function isSummary(value: unknown): value is ApprovedChangePlanSummary {
  if (!value || typeof value !== 'object') return false;
  const plan = value as Record<string, unknown>;
  return (
    typeof plan.planId === 'string' &&
    typeof plan.importRunId === 'string' &&
    (plan.status === 'ready-for-approval' || plan.status === 'blocked') &&
    typeof plan.approvedAt === 'string' &&
    (typeof plan.note === 'string' || plan.note === null) &&
    typeof plan.fieldChanges === 'number' &&
    typeof plan.creations === 'number' &&
    typeof plan.blockers === 'number'
  );
}

function isPreparedSynchronization(
  value: unknown,
): value is PreparedSynchronization & {
  summary: { totalActions: number };
} {
  if (!value || typeof value !== 'object') return false;
  const run = value as Record<string, unknown>;
  const summary = run.summary as Record<string, unknown> | undefined;
  return (
    typeof run.runId === 'string' &&
    typeof run.planId === 'string' &&
    run.status === 'prepared' &&
    !!summary &&
    typeof summary.totalActions === 'number'
  );
}

function isExecutedSynchronization(
  value: unknown,
): value is ExecutedSynchronization & {
  summary: {
    totalActions: number;
    succeededActions: number;
    blockedActions: number;
    failedActions: number;
  };
} {
  if (!value || typeof value !== 'object') return false;
  const run = value as Record<string, unknown>;
  const summary = run.summary as Record<string, unknown> | undefined;
  return (
    typeof run.runId === 'string' &&
    ['completed', 'partially-failed', 'failed'].includes(String(run.status)) &&
    !!summary &&
    typeof summary.totalActions === 'number' &&
    typeof summary.succeededActions === 'number' &&
    typeof summary.blockedActions === 'number' &&
    typeof summary.failedActions === 'number'
  );
}

function isHistoryItem(value: unknown): value is SynchronizationHistoryItem & {
  summary: {
    totalActions: number;
    succeededActions: number;
    blockedActions: number;
    failedActions: number;
  };
} {
  if (!value || typeof value !== 'object') return false;
  const run = value as Record<string, unknown>;
  const summary = run.summary as Record<string, unknown> | undefined;
  return (
    typeof run.runId === 'string' &&
    typeof run.planId === 'string' &&
    ['prepared', 'running', 'completed', 'partially-failed', 'failed'].includes(
      String(run.status),
    ) &&
    typeof run.preparedAt === 'string' &&
    (typeof run.startedAt === 'string' || run.startedAt === null) &&
    (typeof run.completedAt === 'string' || run.completedAt === null) &&
    (typeof run.retryOfRunId === 'string' || run.retryOfRunId === null) &&
    !!summary &&
    typeof summary.totalActions === 'number' &&
    typeof summary.succeededActions === 'number' &&
    typeof summary.blockedActions === 'number' &&
    typeof summary.failedActions === 'number'
  );
}

export async function listSynchronizationHistory(
  fetchImplementation: typeof fetch = fetch,
): Promise<SynchronizationHistoryItem[]> {
  const response = await fetchImplementation('/api/sync-runs', {
    credentials: 'include',
  });
  if (!response.ok) throw new SynchronizationRequestError('REQUEST_FAILED');
  const body = (await response.json()) as { runs?: unknown };
  if (!Array.isArray(body.runs) || !body.runs.every(isHistoryItem)) {
    throw new SynchronizationRequestError('INVALID_RESPONSE');
  }
  return body.runs.map((run) => ({
    runId: run.runId,
    planId: run.planId,
    status: run.status,
    preparedAt: run.preparedAt,
    startedAt: run.startedAt,
    completedAt: run.completedAt,
    retryOfRunId: run.retryOfRunId,
    totalActions: run.summary.totalActions,
    succeededActions: run.summary.succeededActions,
    blockedActions: run.summary.blockedActions,
    failedActions: run.summary.failedActions,
  }));
}

export async function listApprovedChangePlans(
  fetchImplementation: typeof fetch = fetch,
): Promise<ApprovedChangePlanSummary[]> {
  const response = await fetchImplementation('/api/change-plans', {
    credentials: 'include',
  });
  if (!response.ok) throw new SynchronizationRequestError('REQUEST_FAILED');
  const body = (await response.json()) as { plans?: unknown };
  if (!Array.isArray(body.plans) || !body.plans.every(isSummary)) {
    throw new SynchronizationRequestError('INVALID_RESPONSE');
  }
  return body.plans;
}

export async function prepareSynchronization(
  planId: string,
  requestId: string,
  fetchImplementation: typeof fetch = fetch,
): Promise<PreparedSynchronization> {
  const response = await fetchImplementation(
    `/api/change-plans/${encodeURIComponent(planId)}/prepare`,
    {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm: true, requestId }),
    },
  );
  if (!response.ok) throw new SynchronizationRequestError('REQUEST_FAILED');
  const body = (await response.json()) as { run?: unknown };
  if (!isPreparedSynchronization(body.run)) {
    throw new SynchronizationRequestError('INVALID_RESPONSE');
  }
  return {
    runId: body.run.runId,
    planId: body.run.planId,
    status: body.run.status,
    totalActions: body.run.summary.totalActions,
  };
}

export async function prepareSynchronizationRetry(
  sourceRunId: string,
  requestId: string,
  fetchImplementation: typeof fetch = fetch,
): Promise<PreparedSynchronization> {
  const response = await fetchImplementation(
    `/api/sync-runs/${encodeURIComponent(sourceRunId)}/retry`,
    {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm: true, requestId }),
    },
  );
  if (!response.ok) throw new SynchronizationRequestError('REQUEST_FAILED');
  const body = (await response.json()) as { run?: unknown };
  if (!isPreparedSynchronization(body.run)) {
    throw new SynchronizationRequestError('INVALID_RESPONSE');
  }
  return {
    runId: body.run.runId,
    planId: body.run.planId,
    status: body.run.status,
    totalActions: body.run.summary.totalActions,
  };
}

export async function executeSynchronization(
  runId: string,
  fetchImplementation: typeof fetch = fetch,
): Promise<ExecutedSynchronization> {
  const response = await fetchImplementation(
    `/api/sync-runs/${encodeURIComponent(runId)}/execute`,
    {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm: true }),
    },
  );
  if (!response.ok) throw new SynchronizationRequestError('REQUEST_FAILED');
  const body = (await response.json()) as { run?: unknown };
  if (!isExecutedSynchronization(body.run)) {
    throw new SynchronizationRequestError('INVALID_RESPONSE');
  }
  return {
    runId: body.run.runId,
    status: body.run.status,
    totalActions: body.run.summary.totalActions,
    succeededActions: body.run.summary.succeededActions,
    blockedActions: body.run.summary.blockedActions,
    failedActions: body.run.summary.failedActions,
  };
}

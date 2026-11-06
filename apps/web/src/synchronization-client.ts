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

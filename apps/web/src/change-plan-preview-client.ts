import type { MappingPreviewRequest } from './import-client.js';

export type ChangePlanPreview = {
  planId: string;
  importRunId: string;
  createdAt: string;
  status: 'blocked' | 'ready-for-approval';
  updates: Array<{
    decisionId: string;
    candidateKey: string;
    sourceVariantIndex: number;
    destination: { productId: number; variantId: number | null };
    field: string;
    expectedExistingValue: unknown;
    newValue: unknown;
  }>;
  blockers: Array<{ code: string; message: string }>;
  summary: {
    fieldChanges: number;
    keptExisting: number;
    protectedFields: number;
    informationalFields: number;
    unchangedFields: number;
    ignoredVariants: number;
    unresolvedConflicts: number;
  };
};

export class ChangePlanPreviewRequestError extends Error {
  constructor(
    readonly code: 'INVALID_RESPONSE' | 'REQUEST_FAILED' | 'CONFLICT',
  ) {
    super(code);
    this.name = 'ChangePlanPreviewRequestError';
  }
}

export async function requestChangePlanPreview(
  input: MappingPreviewRequest & { importRunId: string },
  fetchImplementation: typeof fetch = fetch,
): Promise<{ plan: ChangePlanPreview; excludedNewVariantCount: number }> {
  const response = await fetchImplementation(
    '/api/import/change-plan-preview',
    {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
  );
  if (response.status === 409)
    throw new ChangePlanPreviewRequestError('CONFLICT');
  if (!response.ok) throw new ChangePlanPreviewRequestError('REQUEST_FAILED');
  const body = (await response.json()) as Record<string, unknown>;
  const plan = body.changePlanPreview as Record<string, unknown> | undefined;
  if (
    !plan ||
    typeof plan.planId !== 'string' ||
    !Array.isArray(plan.updates) ||
    !Array.isArray(plan.blockers) ||
    typeof body.excludedNewVariantCount !== 'number'
  ) {
    throw new ChangePlanPreviewRequestError('INVALID_RESPONSE');
  }
  return {
    plan: plan as ChangePlanPreview,
    excludedNewVariantCount: body.excludedNewVariantCount,
  };
}

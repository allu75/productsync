import type { MappingPreviewRequest } from './import-client.js';

export type ConflictDecisionAction = 'keep-existing' | 'use-supplier';

export type SavedConflictDecision = {
  decisionId: string;
  importRunId: string;
  candidateKey: string;
  sourceVariantIndex: number;
  field: string;
  action: ConflictDecisionAction;
};

export class ConflictDecisionRequestError extends Error {
  constructor(
    readonly code: 'INVALID_RESPONSE' | 'REQUEST_FAILED' | 'CONFLICT',
  ) {
    super(code);
    this.name = 'ConflictDecisionRequestError';
  }
}

export async function saveConflictDecision(
  input: MappingPreviewRequest & {
    importRunId: string;
    decision: {
      decisionId: string;
      candidateKey: string;
      sourceVariantIndex: number;
      field: string;
      action: ConflictDecisionAction;
      note: string | null;
    };
  },
  fetchImplementation: typeof fetch = fetch,
): Promise<SavedConflictDecision> {
  const response = await fetchImplementation('/api/import/conflict-decisions', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (response.status === 409) {
    throw new ConflictDecisionRequestError('CONFLICT');
  }
  if (!response.ok) {
    throw new ConflictDecisionRequestError('REQUEST_FAILED');
  }
  const body = (await response.json()) as { decision?: unknown };
  if (!body.decision || typeof body.decision !== 'object') {
    throw new ConflictDecisionRequestError('INVALID_RESPONSE');
  }
  const decision = body.decision as Record<string, unknown>;
  if (
    typeof decision.decisionId !== 'string' ||
    typeof decision.importRunId !== 'string' ||
    typeof decision.candidateKey !== 'string' ||
    typeof decision.sourceVariantIndex !== 'number' ||
    typeof decision.field !== 'string' ||
    !['keep-existing', 'use-supplier'].includes(String(decision.action))
  ) {
    throw new ConflictDecisionRequestError('INVALID_RESPONSE');
  }
  return decision as SavedConflictDecision;
}

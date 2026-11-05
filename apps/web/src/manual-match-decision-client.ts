import type { VariantMatchPreview } from './import-client.js';

export type ManualMatchCommand =
  | {
      action: 'select-existing';
      destination: { productId: number; variantId: number | null };
      note: null;
    }
  | {
      action: 'create-new' | 'ignore';
      destination: null;
      note: null;
    };

export type SavedManualMatchDecision = {
  decisionId: string;
  importRunId: string;
  candidateKey: string;
  sourceVariantIndex: number;
  action: ManualMatchCommand['action'];
};

export class ManualMatchDecisionRequestError extends Error {
  constructor(readonly code: 'INVALID_RESPONSE' | 'REQUEST_FAILED' | 'CONFLICT') {
    super(code);
    this.name = 'ManualMatchDecisionRequestError';
  }
}

export async function saveManualMatchDecision(
  input: {
    decisionId: string;
    importRunId: string;
    automaticMatch: VariantMatchPreview;
    command: ManualMatchCommand;
  },
  fetchImplementation: typeof fetch = fetch,
): Promise<SavedManualMatchDecision> {
  const automaticMatch = {
    candidateKey: input.automaticMatch.candidateKey,
    sourceVariantIndex: input.automaticMatch.sourceVariantIndex,
    sourceRecordIndex: input.automaticMatch.sourceRecordIndex,
    status: input.automaticMatch.status,
    reason: input.automaticMatch.reason,
    destination: input.automaticMatch.destination
      ? {
          productId: input.automaticMatch.destination.productId,
          variantId: input.automaticMatch.destination.variantId,
          ean: input.automaticMatch.destination.ean,
          sku: input.automaticMatch.destination.sku,
        }
      : null,
    candidates: input.automaticMatch.candidates.map((candidate) => ({
      productId: candidate.productId,
      variantId: candidate.variantId,
      ean: candidate.ean,
      sku: candidate.sku,
    })),
    normalizedIdentifiers: input.automaticMatch.normalizedIdentifiers,
  };
  const response = await fetchImplementation('/api/manual-match-decisions', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...input, automaticMatch }),
  });
  if (response.status === 409) {
    throw new ManualMatchDecisionRequestError('CONFLICT');
  }
  if (!response.ok) {
    throw new ManualMatchDecisionRequestError('REQUEST_FAILED');
  }
  const body = (await response.json()) as { decision?: unknown };
  if (!body.decision || typeof body.decision !== 'object') {
    throw new ManualMatchDecisionRequestError('INVALID_RESPONSE');
  }
  const decision = body.decision as Record<string, unknown>;
  if (
    typeof decision.decisionId !== 'string' ||
    typeof decision.importRunId !== 'string' ||
    typeof decision.candidateKey !== 'string' ||
    typeof decision.sourceVariantIndex !== 'number' ||
    !['select-existing', 'create-new', 'ignore'].includes(
      String(decision.action),
    )
  ) {
    throw new ManualMatchDecisionRequestError('INVALID_RESPONSE');
  }
  return decision as SavedManualMatchDecision;
}

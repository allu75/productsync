import { describe, expect, it, vi } from 'vitest';
import {
  ConflictDecisionRequestError,
  saveConflictDecision,
} from './conflict-decision-client.js';

const request = {
  importRunId: 'run-1',
  sourceName: 'supplier.csv',
  format: 'csv' as const,
  delimiter: 'semicolon' as const,
  content: 'sku;weight\nA-1;780',
  mappings: [
    { sourceField: 'sku', target: 'variant.supplierSku' as const },
    { sourceField: 'weight', target: 'variant.weightGrams' as const },
  ],
  decision: {
    decisionId: 'conflict-1',
    candidateKey: 'group:FAMILY-1',
    sourceVariantIndex: 0,
    field: 'weightGrams',
    action: 'use-supplier' as const,
    note: null,
  },
};

describe('saveConflictDecision', () => {
  it('sends one field choice to the protected endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          decision: {
            ...request.decision,
            importRunId: request.importRunId,
          },
        }),
        {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );

    await expect(
      saveConflictDecision(request, fetchMock),
    ).resolves.toMatchObject({
      decisionId: 'conflict-1',
      field: 'weightGrams',
      action: 'use-supplier',
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/import/conflict-decisions',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        body: expect.stringContaining('conflict-1'),
      }),
    );
  });

  it('reports a stale or forbidden choice as a conflict', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 409 }));
    await expect(saveConflictDecision(request, fetchMock)).rejects.toEqual(
      expect.objectContaining<Partial<ConflictDecisionRequestError>>({
        code: 'CONFLICT',
      }),
    );
  });
});

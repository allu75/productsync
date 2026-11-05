import { describe, expect, it, vi } from 'vitest';
import {
  ManualMatchDecisionRequestError,
  saveManualMatchDecision,
} from './manual-match-decision-client.js';

const input = {
  decisionId: 'decision-1',
  importRunId: 'import-1',
  automaticMatch: {
    candidateKey: 'FAMILY-10', sourceVariantIndex: 0, sourceRecordIndex: 1,
    status: 'unmatched' as const, reason: 'NO_IDENTIFIER_MATCH' as const,
    destination: null, candidates: [],
    normalizedIdentifiers: {
      ean: null, sku: 'ITEM-10-BLUE', eanValidation: 'missing' as const,
    },
  },
  command: { action: 'create-new' as const, destination: null, note: null },
};

describe('saveManualMatchDecision', () => {
  it('sends a session-protected decision', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      decision: {
        decisionId: 'decision-1', importRunId: 'import-1',
        candidateKey: 'FAMILY-10', sourceVariantIndex: 0,
        action: 'create-new',
      },
    }), { status: 201, headers: { 'Content-Type': 'application/json' } }));
    await expect(saveManualMatchDecision(input, fetchMock)).resolves.toMatchObject({
      decisionId: 'decision-1', action: 'create-new',
    });
    expect(fetchMock).toHaveBeenCalledWith('/api/manual-match-decisions',
      expect.objectContaining({ method: 'POST', credentials: 'include' }));
    const request = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(JSON.parse(String(request.body))).toEqual(input);
  });

  it('removes display-only destination details from the audit snapshot', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      decision: {
        decisionId: 'decision-1', importRunId: 'import-1',
        candidateKey: 'FAMILY-10', sourceVariantIndex: 0,
        action: 'create-new',
      },
    }), { status: 201, headers: { 'Content-Type': 'application/json' } }));
    const automaticMatch = {
      ...input.automaticMatch,
      destination: {
        productId: 20, variantId: 31, ean: '5701234567898',
        sku: 'ITEM-10-BLUE', productName: 'Visningsnavn', active: false,
      },
    };
    await saveManualMatchDecision({ ...input, automaticMatch }, fetchMock);
    const request = fetchMock.mock.calls[0]?.[1] as RequestInit;
    const body = JSON.parse(String(request.body));
    expect(body.automaticMatch.destination).toEqual({
      productId: 20, variantId: 31, ean: '5701234567898',
      sku: 'ITEM-10-BLUE',
    });
  });

  it('reports a conflicting decision id', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 409 }));
    await expect(saveManualMatchDecision(input, fetchMock)).rejects.toEqual(
      expect.objectContaining<Partial<ManualMatchDecisionRequestError>>({
        code: 'CONFLICT',
      }),
    );
  });

  it('rejects an invalid response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({}), {
      status: 201, headers: { 'Content-Type': 'application/json' },
    }));
    await expect(saveManualMatchDecision(input, fetchMock)).rejects.toEqual(
      expect.objectContaining<Partial<ManualMatchDecisionRequestError>>({
        code: 'INVALID_RESPONSE',
      }),
    );
  });
});

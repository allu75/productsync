import { describe, expect, it, vi } from 'vitest';
import { compareField } from '../../conflicts/field-comparison.js';
import { recordConflictDecision } from '../../conflicts/conflict-decision.js';
import { approveChangePlan } from '../../planning/change-plan-approval.js';
import { buildChangePlan, type PlannedFieldUpdate } from '../../planning/change-plan.js';
import {
  checkApprovedPlanAgainstPrestaShop,
  PrestaShopFreshnessFieldUnsupportedError,
  readCurrentPrestaShopValues,
} from './freshness.js';

const connection = {
  baseUrl: 'http://localhost:8080',
  apiKey: 'A'.repeat(32),
  languageId: 1,
};

function responseFor(description: string, id = 20): Response {
  return new Response(JSON.stringify({ products: [{ id, description }] }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

function descriptionUpdate(productId = 20): PlannedFieldUpdate {
  return {
    decisionId: 'decision-1',
    candidateKey: 'supplier:wheel',
    sourceVariantIndex: 0,
    destination: { productId, variantId: null },
    field: 'description',
    expectedExistingValue: '<p>Gammel</p>',
    newValue: '<p>Ny</p>',
  };
}

function approvedDescriptionPlan() {
  const comparison = compareField({
    field: 'description',
    existingValue: '<p>Gammel</p>',
    supplierValue: '<p>Ny</p>',
    matchAssurance: 'safe',
  });
  const destination = { productId: 20, variantId: null };
  const decision = recordConflictDecision(
    comparison,
    { action: 'use-supplier', note: 'Beskrivelsen er gennemgået.' },
    {
      decisionId: 'decision-1',
      importRunId: 'run-1',
      candidateKey: 'supplier:wheel',
      sourceVariantIndex: 0,
      destination,
      actorUserId: 'reviewer-1',
      decidedAt: '2026-11-01T21:00:00+01:00',
    },
  );
  const plan = buildChangePlan({
    planId: 'plan-1',
    importRunId: 'run-1',
    createdAt: '2026-11-01T21:01:00+01:00',
    comparisons: [
      {
        candidateKey: 'supplier:wheel',
        sourceVariantIndex: 0,
        destination,
        comparison,
      },
    ],
    decisions: [decision],
    creations: [],
  });
  const approval = approveChangePlan(
    plan,
    { confirmed: true, note: null },
    {
      approvalId: 'approval-1',
      actorUserId: 'approver-1',
      approvedAt: '2026-11-01T21:02:00+01:00',
    },
  );
  return { plan, approval };
}

describe('readCurrentPrestaShopValues', () => {
  it('reads a standard product description in the configured language', async () => {
    let requestedUrl: URL | null = null;
    const fetchMock = vi.fn(
      async (input: string | URL | Request) => {
        requestedUrl = new URL(input instanceof Request ? input.url : input);
        return responseFor('<p>Gammel</p>');
      },
    );
    const values = await readCurrentPrestaShopValues(
      connection,
      [descriptionUpdate()],
      fetchMock,
    );

    expect(values).toEqual([
      {
        destination: { productId: 20, variantId: null },
        field: 'description',
        value: '<p>Gammel</p>',
      },
    ]);
    expect(requestedUrl).not.toBeNull();
    expect(requestedUrl!.pathname).toBe('/api/products/');
    expect(requestedUrl!.searchParams.get('display')).toBe('[id,description]');
    expect(requestedUrl!.searchParams.get('filter[id]')).toBe('[20]');
    expect(requestedUrl!.searchParams.get('language')).toBe('1');
  });

  it('reads each product only once for repeated description updates', async () => {
    const fetchMock = vi.fn(async () => responseFor('<p>Gammel</p>'));
    await readCurrentPrestaShopValues(
      connection,
      [descriptionUpdate(), { ...descriptionUpdate(), decisionId: 'decision-2' }],
      fetchMock,
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rejects fields without an explicit safe adapter mapping', async () => {
    const unsupported = { ...descriptionUpdate(), field: 'weightGrams' as const };

    await expect(
      readCurrentPrestaShopValues(connection, [unsupported], vi.fn()),
    ).rejects.toBeInstanceOf(PrestaShopFreshnessFieldUnsupportedError);
  });

  it('rejects descriptions targeted at a combination', async () => {
    const unsupported = {
      ...descriptionUpdate(),
      destination: { productId: 20, variantId: 4 },
    };

    await expect(
      readCurrentPrestaShopValues(connection, [unsupported], vi.fn()),
    ).rejects.toBeInstanceOf(PrestaShopFreshnessFieldUnsupportedError);
  });

  it('rejects an unexpected product response', async () => {
    await expect(
      readCurrentPrestaShopValues(
        connection,
        [descriptionUpdate()],
        vi.fn(async () => responseFor('Beskrivelse', 99)),
      ),
    ).rejects.toThrow('ukendt beskrivelsesformat');
  });
});

describe('checkApprovedPlanAgainstPrestaShop', () => {
  it('passes a freshly reread unchanged description to the generic check', async () => {
    const { plan, approval } = approvedDescriptionPlan();
    const result = await checkApprovedPlanAgainstPrestaShop({
      connection,
      plan,
      approval,
      checkedAt: '2026-11-01T21:03:00+01:00',
      fetchImplementation: vi.fn(async () => responseFor('<p>Gammel</p>')),
    });

    expect(result.status).toBe('ready');
    expect(result.readyUpdates).toHaveLength(1);
  });

  it('blocks a description changed in PrestaShop after approval', async () => {
    const { plan, approval } = approvedDescriptionPlan();
    const result = await checkApprovedPlanAgainstPrestaShop({
      connection,
      plan,
      approval,
      checkedAt: '2026-11-01T21:03:00+01:00',
      fetchImplementation: vi.fn(async () => responseFor('<p>Nyere lokal</p>')),
    });

    expect(result.status).toBe('blocked');
    expect(result.blockedUpdates[0]).toEqual(
      expect.objectContaining({
        code: 'DESTINATION_VALUE_CHANGED',
        currentValue: '<p>Nyere lokal</p>',
      }),
    );
  });
});

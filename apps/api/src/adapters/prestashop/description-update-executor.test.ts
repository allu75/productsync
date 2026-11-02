import { describe, expect, it, vi } from 'vitest';
import { compareField } from '../../conflicts/field-comparison.js';
import { recordConflictDecision } from '../../conflicts/conflict-decision.js';
import { approveChangePlan } from '../../planning/change-plan-approval.js';
import { buildChangePlan } from '../../planning/change-plan.js';
import {
  buildProductDescriptionPatchXml,
  executeApprovedDescriptionUpdate,
} from './description-update-executor.js';

const connection = {
  baseUrl: 'http://localhost:8080',
  apiKey: 'W'.repeat(32),
  languageId: 1,
};

function approvedPlan(existingValue = 'Original', newValue = 'Ny') {
  const comparison = compareField({
    field: 'description',
    existingValue,
    supplierValue: newValue,
    matchAssurance: 'safe',
  });
  const destination = { productId: 20, variantId: null };
  const decision = recordConflictDecision(
    comparison,
    { action: 'use-supplier', note: 'Godkendt.' },
    {
      decisionId: 'decision-1',
      importRunId: 'import-1',
      candidateKey: 'supplier:wheel',
      sourceVariantIndex: 0,
      destination,
      actorUserId: 'reviewer-1',
      decidedAt: '2026-11-02T10:00:00Z',
    },
  );
  const plan = buildChangePlan({
    planId: 'plan-1',
    importRunId: 'import-1',
    createdAt: '2026-11-02T10:01:00Z',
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
      approvedAt: '2026-11-02T10:02:00Z',
    },
  );
  return { plan, approval };
}

function versionResponse(version = '9.2.1'): Response {
  return new Response('<prestashop />', {
    headers: { 'PSWS-Version': version },
  });
}

function descriptionResponse(value: string): Response {
  return Response.json({ products: [{ id: 20, description: value }] });
}

describe('approved PrestaShop description execution', () => {
  it('uses a minimal localized description patch and protects CDATA', () => {
    expect(buildProductDescriptionPatchXml(20, 1, 'Ny ]]> tekst')).toContain(
      '<description><language id="1"><![CDATA[Ny ]]]]><![CDATA[> tekst]]></language></description>',
    );
  });

  it('rechecks, patches and verifies an approved description update', async () => {
    const { plan, approval } = approvedPlan();
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(versionResponse())
      .mockResolvedValueOnce(descriptionResponse('Original'))
      .mockResolvedValueOnce(new Response('', { status: 200 }))
      .mockResolvedValueOnce(descriptionResponse('Ny'));

    await expect(
      executeApprovedDescriptionUpdate({
        connection,
        plan,
        approval,
        checkedAt: '2026-11-02T10:03:00Z',
        fetchImplementation,
      }),
    ).resolves.toEqual(
      expect.objectContaining({
        status: 'succeeded',
        previousValue: 'Original',
        newValue: 'Ny',
        writePerformed: true,
      }),
    );
    expect(fetchImplementation.mock.calls[2]?.[1]?.method).toBe('PATCH');
  });

  it('treats an already applied target value as success without another PATCH', async () => {
    const { plan, approval } = approvedPlan();
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(versionResponse())
      .mockResolvedValueOnce(descriptionResponse('Ny'));

    await expect(
      executeApprovedDescriptionUpdate({
        connection,
        plan,
        approval,
        checkedAt: '2026-11-02T10:03:00Z',
        fetchImplementation,
      }),
    ).resolves.toEqual(
      expect.objectContaining({ status: 'succeeded', writePerformed: false }),
    );
    expect(fetchImplementation).toHaveBeenCalledTimes(2);
  });

  it('blocks without PATCH when the destination changed', async () => {
    const { plan, approval } = approvedPlan();
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(versionResponse())
      .mockResolvedValueOnce(descriptionResponse('Changed elsewhere'));

    await expect(
      executeApprovedDescriptionUpdate({
        connection,
        plan,
        approval,
        checkedAt: '2026-11-02T10:03:00Z',
        fetchImplementation,
      }),
    ).resolves.toEqual(
      expect.objectContaining({
        status: 'blocked',
        code: 'DESTINATION_VALUE_CHANGED',
      }),
    );
    expect(fetchImplementation).toHaveBeenCalledTimes(2);
  });

  it('blocks all product access on an unverified PrestaShop version', async () => {
    const { plan, approval } = approvedPlan();
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(versionResponse('9.2.2'));

    await expect(
      executeApprovedDescriptionUpdate({
        connection,
        plan,
        approval,
        checkedAt: '2026-11-02T10:03:00Z',
        fetchImplementation,
      }),
    ).rejects.toThrow('Skrivning er blokeret');
    expect(fetchImplementation).toHaveBeenCalledOnce();
  });

  it('fails when the written value cannot be verified', async () => {
    const { plan, approval } = approvedPlan();
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(versionResponse())
      .mockResolvedValueOnce(descriptionResponse('Original'))
      .mockResolvedValueOnce(new Response('', { status: 200 }))
      .mockResolvedValueOnce(descriptionResponse('Original'));

    await expect(
      executeApprovedDescriptionUpdate({
        connection,
        plan,
        approval,
        checkedAt: '2026-11-02T10:03:00Z',
        fetchImplementation,
      }),
    ).rejects.toThrow('bekræftede ikke');
  });
});

import { describe, expect, it, vi } from 'vitest';
import {
  ChangePlanPreviewRequestError,
  approveChangePlan,
  requestChangePlanPreview,
} from './change-plan-preview-client.js';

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
};

describe('requestChangePlanPreview', () => {
  it('returns a write-free field plan', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          excludedNewVariantCount: 0,
          approvalBasisFingerprint: 'a'.repeat(64),
          changePlanPreview: {
            planId: 'preview-1',
            importRunId: 'run-1',
            createdAt: '2026-11-06T12:00:00.000Z',
            status: 'ready-for-approval',
            updates: [],
            creations: [],
            blockers: [],
            summary: {},
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    await expect(
      requestChangePlanPreview(request, fetchMock),
    ).resolves.toMatchObject({
      plan: { status: 'ready-for-approval' },
      approvalBasisFingerprint: 'a'.repeat(64),
      excludedNewVariantCount: 0,
    });
  });

  it('submits explicit approval separately from preview', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          approval: {
            approvalId: 'approval-1',
            planId: 'plan-1',
            actorUserId: 'user-1',
            approvedAt: '2026-11-06T12:00:00.000Z',
            note: null,
          },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await expect(
      approveChangePlan(
        {
          ...request,
          expectedApprovalBasisFingerprint: 'a'.repeat(64),
          approval: {
            approvalId: 'approval-1',
            confirmed: true,
            note: null,
          },
        },
        fetchMock,
      ),
    ).resolves.toMatchObject({ planId: 'plan-1', actorUserId: 'user-1' });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/import/change-plan-approvals',
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    );
  });

  it('reports stale decisions as a conflict', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 409 }));
    await expect(requestChangePlanPreview(request, fetchMock)).rejects.toEqual(
      expect.objectContaining<Partial<ChangePlanPreviewRequestError>>({
        code: 'CONFLICT',
      }),
    );
  });
});

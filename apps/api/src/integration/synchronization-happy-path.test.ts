import { describe, expect, it } from 'vitest';

import { recordConflictDecision } from '../conflicts/conflict-decision.js';
import { compareField } from '../conflicts/field-comparison.js';
import { parseCsvSource } from '../importing/csv-parser.js';
import type { SupplierMappingProfile } from '../importing/mapping-profile.js';
import { createMappingPreview } from '../importing/mapping-preview.js';
import { buildNormalizedProductCandidates } from '../importing/normalized-candidate-builder.js';
import { matchCandidateVariants } from '../matching/variant-matcher.js';
import { approveChangePlan } from '../planning/change-plan-approval.js';
import { buildChangePlan } from '../planning/change-plan.js';
import {
  completeSyncRun,
  recordSyncActionResult,
  startSyncRun,
} from '../synchronization/sync-run-lifecycle.js';
import { prepareSyncRun } from '../synchronization/sync-run.js';

const profile: SupplierMappingProfile = {
  profileId: 'happy-path-supplier',
  name: 'Happy path supplier',
  source: { format: 'csv', delimiter: 'semicolon' },
  groupingSourceField: 'group_code',
  mappings: [
    {
      sourceField: 'group_code',
      target: { kind: 'field', field: 'group.externalGroupReference' },
      transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
    },
    {
      sourceField: 'product_name',
      target: { kind: 'field', field: 'group.name' },
      transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
    },
    {
      sourceField: 'sku',
      target: { kind: 'field', field: 'variant.supplierSku' },
      transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
    },
    {
      sourceField: 'ean',
      target: { kind: 'field', field: 'variant.ean' },
      transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
    },
    {
      sourceField: 'weight_grams',
      target: {
        kind: 'field',
        field: 'variant.dimensions.weightGrams',
      },
      transformations: [{ kind: 'parse-integer' }],
    },
  ],
};

describe('complete synchronization happy path', () => {
  it('turns a supplier row into an approved and completed simulated update', () => {
    const importRunId = 'happy-path-import-1';
    const actorUserId = 'happy-path-user-1';
    const source = parseCsvSource({
      sourceName: 'happy-path-supplier.csv',
      delimiter: 'semicolon',
      content: [
        'group_code;product_name;sku;ean;weight_grams',
        'FAMILY-10;Protective gear;ITEM-BLUE;5701234567899;225',
      ].join('\n'),
    });

    const preview = createMappingPreview(source, profile);
    expect(preview.success).toBe(true);
    if (!preview.success) throw new Error('Mappingforhåndsvisningen fejlede.');

    const candidates = buildNormalizedProductCandidates(
      preview,
      profile,
      importRunId,
    );
    expect(candidates.issueCount).toBe(0);
    expect(candidates.candidates).toHaveLength(1);

    const candidate = candidates.candidates[0]!;
    const sourceVariant = candidate.product.variants[0]!;
    const [match] = matchCandidateVariants(candidate, [
      {
        productId: 20,
        variantId: 40,
        ean: '5701234567899',
        sku: 'ITEM-BLUE',
      },
    ]);
    expect(match).toMatchObject({
      status: 'safe-ean',
      destination: { productId: 20, variantId: 40 },
    });
    if (!match?.destination) throw new Error('Varianten skulle have et match.');
    const destination = {
      productId: match.destination.productId,
      variantId: match.destination.variantId,
    };

    const comparison = compareField({
      field: 'weightGrams',
      existingValue: 200,
      supplierValue: sourceVariant.dimensions.weightGrams,
      matchAssurance: 'safe',
    });
    const decision = recordConflictDecision(
      comparison,
      { action: 'use-supplier', note: 'Kontrolleret i happy path-testen.' },
      {
        decisionId: 'happy-path-decision-1',
        importRunId,
        candidateKey: match.candidateKey,
        sourceVariantIndex: match.sourceVariantIndex,
        destination,
        actorUserId,
        decidedAt: '2026-11-16T12:00:00+01:00',
      },
    );

    const plan = buildChangePlan({
      planId: 'happy-path-plan-1',
      importRunId,
      createdAt: '2026-11-16T12:01:00+01:00',
      comparisons: [
        {
          candidateKey: match.candidateKey,
          sourceVariantIndex: match.sourceVariantIndex,
          destination,
          comparison,
        },
      ],
      decisions: [decision],
      creations: [],
    });
    expect(plan).toMatchObject({
      status: 'ready-for-approval',
      summary: { fieldChanges: 1, updatedProducts: 1 },
    });
    expect(plan.updates[0]).toMatchObject({
      field: 'weightGrams',
      expectedExistingValue: 200,
      newValue: 225,
    });

    const approval = approveChangePlan(
      plan,
      { confirmed: true, note: 'Happy path godkendt.' },
      {
        approvalId: 'happy-path-approval-1',
        actorUserId,
        approvedAt: '2026-11-16T12:02:00+01:00',
      },
    );
    const prepared = prepareSyncRun(plan, approval, {
      runId: 'happy-path-sync-1',
      initiatedByUserId: actorUserId,
      preparedAt: '2026-11-16T12:03:00+01:00',
      retryOfRunId: null,
    });
    expect(prepared).toMatchObject({
      status: 'prepared',
      summary: { totalActions: 1, pendingActions: 1 },
    });

    const running = startSyncRun(prepared, {
      actorUserId,
      startedAt: '2026-11-16T12:04:00+01:00',
    });
    const withResult = recordSyncActionResult(
      running,
      {
        actionId: prepared.actions[0]!.actionId,
        status: 'succeeded',
        error: null,
      },
      {
        startedAt: '2026-11-16T12:04:01+01:00',
        completedAt: '2026-11-16T12:04:02+01:00',
      },
    );
    const completed = completeSyncRun(withResult, {
      completedAt: '2026-11-16T12:04:03+01:00',
    });

    expect(completed).toMatchObject({
      status: 'completed',
      initiatedByUserId: actorUserId,
      summary: {
        totalActions: 1,
        pendingActions: 0,
        succeededActions: 1,
        blockedActions: 0,
        failedActions: 0,
      },
    });
    expect(completed.actions[0]!.actionSnapshot).toMatchObject({
      candidateKey: candidate.candidateKey,
      field: 'weightGrams',
      newValue: 225,
      decisionId: decision.decisionId,
    });
  });
});

import { Router, type Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedUser } from '../auth/auth-service.js';
import { CsvSourceError, parseCsvSource } from '../importing/csv-parser.js';
import { XmlSourceError, parseXmlSource } from '../importing/xml-parser.js';
import { createMappingPreview } from '../importing/mapping-preview.js';
import { buildNormalizedProductCandidates } from '../importing/normalized-candidate-builder.js';
import {
  buildConflictPreview,
  type ConflictDestinationSnapshot,
} from '../conflicts/conflict-preview.js';
import {
  recordConflictDecision,
  type ConflictDecision,
} from '../conflicts/conflict-decision.js';
import type { ManualMatchDecision } from '../matching/manual-match-decision.js';
import {
  matchCandidateVariants,
  type MatchTargetVariant,
} from '../matching/variant-matcher.js';
import type {
  FieldMapping,
  MappingTarget,
  MappingTransformation,
  SupplierMappingProfile,
} from '../importing/mapping-profile.js';
import {
  buildChangePlan,
  type ChangePlan,
  type DraftProductCreation,
} from '../planning/change-plan.js';
import type { ProductCreationPlan } from '../adapters/prestashop/product-creation-plan.js';
import {
  approveChangePlan,
  calculateChangePlanApprovalBasisFingerprint,
  type ChangePlanApproval,
} from '../planning/change-plan-approval.js';
import { randomUUID } from 'node:crypto';

const MAX_SOURCE_SIZE = 1_000_000;
const MAX_MATCH_DESTINATIONS = 200;
const previewRequestSchema = z
  .object({
    sourceName: z.string().trim().min(1).max(255),
    format: z.enum(['csv', 'xml']),
    content: z.string().min(1).max(MAX_SOURCE_SIZE),
    delimiter: z.enum(['comma', 'semicolon']).optional(),
    recordPath: z.string().trim().min(1).max(255).optional(),
  })
  .strict()
  .superRefine((input, context) => {
    if (input.format === 'csv' && !input.delimiter) {
      context.addIssue({
        code: 'custom',
        path: ['delimiter'],
        message: 'CSV-filer kræver et skilletegn.',
      });
    }
    if (input.format === 'xml' && !input.recordPath) {
      context.addIssue({
        code: 'custom',
        path: ['recordPath'],
        message: 'XML-filer kræver en poststi.',
      });
    }
  });

const mappingChoiceSchema = z.enum([
  'group.externalGroupReference',
  'group.name',
  'variant.supplierSku',
  'variant.ean',
  'variant.name',
  'variant.purchasePriceDkk',
  'variant.weightGrams',
  'variant.attributeColour',
  'variant.attributeSize',
  'variant.supplierStockStatus',
]);

const stockStatusRuleSchema = z.object({
  sourceValue: z.string().trim().min(1).max(255),
  targetStatus: z.enum(['available', 'limited', 'unavailable', 'unknown']),
});

const mappingPreviewRequestSchema = previewRequestSchema.and(
  z
    .object({
      mappings: z
        .array(
          z.object({
            sourceField: z.string().trim().min(1).max(255),
            target: mappingChoiceSchema,
            stockStatusRules: z
              .array(stockStatusRuleSchema)
              .min(1)
              .max(50)
              .optional(),
          }),
        )
        .min(1)
        .max(20),
    })
    .superRefine((input, context) => {
      input.mappings.forEach((mapping, index) => {
        if (
          mapping.target === 'variant.supplierStockStatus' &&
          !mapping.stockStatusRules
        ) {
          context.addIssue({
            code: 'custom',
            path: ['mappings', index, 'stockStatusRules'],
            message: 'Leverandørens lagerværdier skal have en valgt betydning.',
          });
        }
      });
    }),
);

const conflictPreviewRequestSchema = mappingPreviewRequestSchema.and(
  z.object({ importRunId: z.string().trim().min(1).max(255) }),
);

const conflictDecisionRequestSchema = conflictPreviewRequestSchema.and(
  z.object({
    decision: z
      .object({
        decisionId: z.string().trim().min(1).max(128),
        candidateKey: z.string().trim().min(1).max(512),
        sourceVariantIndex: z.number().int().nonnegative(),
        field: z.enum([
          'description',
          'purchasePrice',
          'specification',
          'depthMillimeters',
          'widthMillimeters',
          'heightMillimeters',
          'weightGrams',
          'ean',
          'images',
          'salePrice',
          'categories',
          'supplierStock',
        ]),
        action: z.enum(['keep-existing', 'use-supplier']),
        note: z.string().trim().min(1).max(1000).nullable(),
      })
      .strict(),
  }),
);

const changePlanApprovalRequestSchema = conflictPreviewRequestSchema.and(
  z.object({
    expectedApprovalBasisFingerprint: z.string().regex(/^[0-9a-f]{64}$/),
    approval: z
      .object({
        approvalId: z.string().trim().min(1).max(128),
        confirmed: z.literal(true),
        note: z.string().trim().min(1).max(1000).nullable(),
      })
      .strict(),
  }),
);

type MappingChoice = z.infer<typeof mappingChoiceSchema>;

function mappingForChoice(
  sourceField: string,
  choice: MappingChoice,
  stockStatusRules: z.infer<typeof stockStatusRuleSchema>[] = [],
): FieldMapping {
  const textTransformations: MappingTransformation[] = [
    { kind: 'trim' },
    { kind: 'empty-to-null' },
  ];
  let target: MappingTarget;
  let transformations = textTransformations;

  if (choice === 'variant.purchasePriceDkk') {
    target = {
      kind: 'money',
      field: 'variant.purchasePrice',
      currency: 'DKK',
      taxBasis: 'unknown',
    };
    transformations = [
      ...textTransformations,
      { kind: 'parse-decimal', decimalSeparator: 'comma' },
    ];
  } else if (choice === 'variant.weightGrams') {
    target = {
      kind: 'field',
      field: 'variant.dimensions.weightGrams',
    };
    transformations = [
      ...textTransformations,
      { kind: 'parse-decimal', decimalSeparator: 'comma' },
      { kind: 'weight-to-grams', sourceUnit: 'gram' },
    ];
  } else if (
    choice === 'variant.attributeColour' ||
    choice === 'variant.attributeSize'
  ) {
    target = {
      kind: 'named-value',
      field: 'variant.attribute',
      name: choice === 'variant.attributeColour' ? 'Farve' : 'Størrelse',
      unit: null,
    };
  } else if (choice === 'variant.supplierStockStatus') {
    target = {
      kind: 'field',
      field: 'variant.supplierStock.status',
    };
    transformations = [
      ...textTransformations,
      {
        kind: 'map-stock-status',
        caseSensitive: false,
        values: stockStatusRules,
      },
    ];
  } else {
    target = { kind: 'field', field: choice };
  }

  return { sourceField, target, transformations };
}

function authenticatedUser(response: Response) {
  return response.locals.authenticatedUser as AuthenticatedUser | undefined;
}

type MappingPreviewInput = z.infer<typeof mappingPreviewRequestSchema>;

function createMappedImport(input: MappingPreviewInput) {
  const document =
    input.format === 'csv'
      ? parseCsvSource({
          sourceName: input.sourceName,
          content: input.content,
          delimiter: input.delimiter!,
        })
      : parseXmlSource({
          sourceName: input.sourceName,
          content: input.content,
          recordPath: input.recordPath!,
        });
  const groupingMapping = input.mappings.find(
    (mapping) => mapping.target === 'group.externalGroupReference',
  );
  const temporaryProfile: SupplierMappingProfile = {
    profileId: 'temporary-preview',
    name: 'Midlertidig forhåndsvisning',
    source:
      input.format === 'csv'
        ? { format: 'csv', delimiter: input.delimiter! }
        : { format: 'xml', recordPath: input.recordPath! },
    groupingSourceField: groupingMapping?.sourceField ?? null,
    mappings: input.mappings.map((mapping) =>
      mappingForChoice(
        mapping.sourceField,
        mapping.target,
        mapping.stockStatusRules,
      ),
    ),
  };
  const result = createMappingPreview(document, temporaryProfile);
  const normalizedPreview = result.success
    ? buildNormalizedProductCandidates(
        result,
        temporaryProfile,
        'temporary-preview',
      )
    : null;
  return { result, normalizedPreview, temporaryProfile };
}

export type ImportPreviewApiDependencies = {
  productCreationDefaults?: Pick<
    ProductCreationPlan,
    'languageId' | 'shopId' | 'categoryId' | 'taxRulesGroupId'
  >;
  loadMatchTargets?: () => Promise<{
    productsScanned: number;
    destinations: MatchTargetVariant[];
  }>;
  listLatestMatchDecisions?: (
    importRunId: string,
    actorUserId: string,
  ) => Promise<ManualMatchDecision[]>;
  loadConflictDestinationSnapshots?: (
    destinations: Array<{ productId: number; variantId: number | null }>,
  ) => Promise<ConflictDestinationSnapshot[]>;
  saveConflictDecision?: (
    decision: ConflictDecision,
  ) => Promise<ConflictDecision>;
  listLatestConflictDecisions?: (
    importRunId: string,
    actorUserId: string,
  ) => Promise<ConflictDecision[]>;
  saveApprovedChangePlan?: (
    plan: ChangePlan,
    approval: ChangePlanApproval,
  ) => Promise<ChangePlanApproval>;
};

async function authoritativeConflictPreview(
  input: z.infer<typeof conflictPreviewRequestSchema>,
  actorUserId: string,
  dependencies: ImportPreviewApiDependencies,
) {
  if (
    !dependencies.listLatestMatchDecisions ||
    !dependencies.loadConflictDestinationSnapshots
  ) {
    throw new Error('CONFLICT_PREVIEW_UNAVAILABLE');
  }
  const { result, normalizedPreview } = createMappedImport(input);
  if (!result.success || !normalizedPreview) {
    throw new Error('CONFLICT_PREVIEW_SOURCE_INVALID');
  }
  const actionableCandidates = normalizedPreview.candidates.filter(
    (candidate) => candidate.issues.length === 0,
  );
  const decisions = await dependencies.listLatestMatchDecisions(
    input.importRunId,
    actorUserId,
  );
  const selectedDestinations = new Map<
    string,
    { productId: number; variantId: number | null }
  >();
  for (const decision of decisions) {
    if (decision.action === 'select-existing' && decision.destination) {
      selectedDestinations.set(
        `${decision.destination.productId}:${decision.destination.variantId ?? 'product'}`,
        decision.destination,
      );
    }
  }
  const destinations = await dependencies.loadConflictDestinationSnapshots([
    ...selectedDestinations.values(),
  ]);
  return {
    decisions,
    candidates: actionableCandidates,
    preview: buildConflictPreview({
      candidates: actionableCandidates,
      decisions,
      destinations,
    }),
  };
}

function creationSlug(value: string): string {
  const slug = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('en-US')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 128)
    .replace(/-+$/g, '');
  return slug || 'nyt-produkt';
}

function draftProductCreations(
  candidates: Awaited<
    ReturnType<typeof authoritativeConflictPreview>
  >['candidates'],
  preview: Awaited<ReturnType<typeof authoritativeConflictPreview>>['preview'],
  defaults: NonNullable<
    ImportPreviewApiDependencies['productCreationDefaults']
  >,
): DraftProductCreation[] {
  const candidatesByKey = new Map(
    candidates.map((candidate) => [candidate.candidateKey, candidate]),
  );
  const selectedIndexes = new Map<string, number[]>();
  for (const item of preview.items) {
    if (item.status !== 'create-new') continue;
    selectedIndexes.set(item.candidateKey, [
      ...(selectedIndexes.get(item.candidateKey) ?? []),
      item.sourceVariantIndex,
    ]);
  }

  return [...selectedIndexes.entries()].map(
    ([candidateKey, sourceVariantIndexes]) => {
      const candidate = candidatesByKey.get(candidateKey);
      if (!candidate) throw new Error('CHANGE_PLAN_CREATION_SOURCE_MISSING');
      const variants = sourceVariantIndexes.map(
        (index) => candidate.product.variants[index],
      );
      if (variants.some((variant) => !variant || !variant.supplierSku)) {
        throw new Error('CHANGE_PLAN_CREATION_SOURCE_MISSING');
      }
      const reference =
        candidate.product.mainReference ??
        candidate.product.externalGroupReference ??
        variants[0]?.supplierSku;
      const name = candidate.product.name ?? variants[0]?.name ?? reference;
      if (!reference || !name) {
        throw new Error('CHANGE_PLAN_CREATION_FIELDS_MISSING');
      }
      return {
        candidateKey,
        sourceVariantIndexes,
        variants: variants.map((variant, position) => ({
          sourceVariantIndex: sourceVariantIndexes[position]!,
          supplierSku: variant!.supplierSku!,
          ean: variant!.ean,
          name: variant!.name,
          attributes: variant!.attributes.map(({ name, value }) => ({
            name,
            value,
          })),
          weightGrams: variant!.dimensions.weightGrams,
        })),
        plan: {
          ...defaults,
          productType:
            sourceVariantIndexes.length > 1 ? 'combinations' : 'standard',
          reference: reference.slice(0, 64),
          name: name.slice(0, 128),
          linkRewrite: creationSlug(name),
        },
      };
    },
  );
}

async function authoritativeChangePlan(
  input: z.infer<typeof conflictPreviewRequestSchema>,
  actorUserId: string,
  dependencies: ImportPreviewApiDependencies,
) {
  if (!dependencies.listLatestConflictDecisions) {
    throw new Error('CHANGE_PLAN_PREVIEW_UNAVAILABLE');
  }
  const { preview, candidates } = await authoritativeConflictPreview(
    input,
    actorUserId,
    dependencies,
  );
  const decisions = await dependencies.listLatestConflictDecisions(
    input.importRunId,
    actorUserId,
  );
  const comparisons = preview.items.flatMap((item) =>
    item.status === 'compare-existing' && item.destination
      ? item.comparisons.map((comparison) => ({
          candidateKey: item.candidateKey,
          sourceVariantIndex: item.sourceVariantIndex,
          destination: item.destination!,
          comparison,
        }))
      : [],
  );
  const creationItems = preview.items.filter(
    (item) => item.status === 'create-new',
  );
  if (creationItems.length > 0 && !dependencies.productCreationDefaults) {
    throw new Error('CHANGE_PLAN_CREATION_DEFAULTS_UNAVAILABLE');
  }
  const creations = dependencies.productCreationDefaults
    ? draftProductCreations(
        candidates,
        preview,
        dependencies.productCreationDefaults,
      )
    : [];
  const plan: ChangePlan = buildChangePlan({
    planId: `plan-${randomUUID()}`,
    importRunId: input.importRunId,
    createdAt: new Date().toISOString(),
    comparisons,
    decisions,
    creations,
    ignoredVariantKeys: preview.items
      .filter((item) => item.status === 'ignored')
      .map((item) => `${item.candidateKey}:${item.sourceVariantIndex}`),
  });
  return {
    plan,
    excludedNewVariantCount: 0,
  };
}

export function createImportPreviewRouter(
  dependencies: ImportPreviewApiDependencies = {},
): Router {
  const router = Router();

  router.post('/import/preview', (request, response) => {
    if (!authenticatedUser(response)) {
      response.status(401).json({ code: 'AUTHENTICATION_REQUIRED' });
      return;
    }

    const input = previewRequestSchema.safeParse(request.body);
    if (!input.success) {
      response.status(422).json({ code: 'INVALID_IMPORT_PREVIEW_REQUEST' });
      return;
    }

    try {
      const document =
        input.data.format === 'csv'
          ? parseCsvSource({
              sourceName: input.data.sourceName,
              content: input.data.content,
              delimiter: input.data.delimiter!,
            })
          : parseXmlSource({
              sourceName: input.data.sourceName,
              content: input.data.content,
              recordPath: input.data.recordPath!,
            });

      response.json({
        preview: {
          sourceName: document.sourceName,
          format: document.format,
          discoveredFields: document.discoveredFields,
          distinctValues: Object.fromEntries(
            document.discoveredFields.map((field) => [
              field,
              [
                ...new Set(
                  document.records
                    .map((record) => record.values[field]?.trim())
                    .filter((value): value is string => Boolean(value)),
                ),
              ].slice(0, 50),
            ]),
          ),
          recordCount: document.records.length,
          records: document.records.slice(0, 5),
          truncated: document.records.length > 5,
        },
      });
    } catch (error) {
      if (error instanceof CsvSourceError || error instanceof XmlSourceError) {
        response.status(422).json({ code: error.code, message: error.message });
        return;
      }
      throw error;
    }
  });

  router.post('/import/mapping-preview', async (request, response) => {
    if (!authenticatedUser(response)) {
      response.status(401).json({ code: 'AUTHENTICATION_REQUIRED' });
      return;
    }

    const input = mappingPreviewRequestSchema.safeParse(request.body);
    if (!input.success) {
      response.status(422).json({ code: 'INVALID_MAPPING_PREVIEW_REQUEST' });
      return;
    }

    try {
      const { result, normalizedPreview, temporaryProfile } =
        createMappedImport(input.data);
      let matchingPreview:
        | {
            status: 'ready';
            productsScanned: number;
            variants: ReturnType<typeof matchCandidateVariants>;
            destinations: MatchTargetVariant[];
            destinationsTruncated: boolean;
          }
        | { status: 'unavailable' }
        | undefined;

      if (normalizedPreview && dependencies.loadMatchTargets) {
        try {
          const targetIndex = await dependencies.loadMatchTargets();
          matchingPreview = {
            status: 'ready',
            productsScanned: targetIndex.productsScanned,
            variants: normalizedPreview.candidates
              .filter((candidate) => candidate.issues.length === 0)
              .flatMap((candidate) =>
                matchCandidateVariants(candidate, targetIndex.destinations),
              ),
            destinations: targetIndex.destinations.slice(
              0,
              MAX_MATCH_DESTINATIONS,
            ),
            destinationsTruncated:
              targetIndex.destinations.length > MAX_MATCH_DESTINATIONS,
          };
        } catch {
          matchingPreview = { status: 'unavailable' };
        }
      }

      response.json({
        mappingPreview: result.success
          ? {
              ...result,
              readyRecordCount: result.records.filter(
                (record) => record.status === 'ready',
              ).length,
              invalidRecordCount: result.records.filter(
                (record) => record.status === 'has-errors',
              ).length,
              records: result.records.slice(0, 5),
              profileDocument: {
                source: temporaryProfile.source,
                groupingSourceField: temporaryProfile.groupingSourceField,
                mappings: temporaryProfile.mappings,
              },
              normalizedPreview: normalizedPreview && {
                candidateCount: normalizedPreview.candidateCount,
                actionableCandidateCount: normalizedPreview.candidates.filter(
                  (candidate) => candidate.issues.length === 0,
                ).length,
                issueCount: normalizedPreview.issueCount,
                candidates: normalizedPreview.candidates.slice(0, 20),
                truncated: normalizedPreview.candidateCount > 20,
              },
              matchingPreview,
            }
          : result,
      });
    } catch (error) {
      if (error instanceof CsvSourceError || error instanceof XmlSourceError) {
        response.status(422).json({ code: error.code, message: error.message });
        return;
      }
      throw error;
    }
  });

  router.post('/import/conflict-preview', async (request, response) => {
    const actor = authenticatedUser(response);
    if (!actor) {
      response.status(401).json({ code: 'AUTHENTICATION_REQUIRED' });
      return;
    }
    if (
      !dependencies.listLatestMatchDecisions ||
      !dependencies.loadConflictDestinationSnapshots
    ) {
      response.status(503).json({ code: 'CONFLICT_PREVIEW_UNAVAILABLE' });
      return;
    }

    const input = conflictPreviewRequestSchema.safeParse(request.body);
    if (!input.success) {
      response.status(422).json({ code: 'INVALID_CONFLICT_PREVIEW_REQUEST' });
      return;
    }

    try {
      const { decisions, preview } = await authoritativeConflictPreview(
        input.data,
        actor.userId,
        dependencies,
      );

      response.json({
        conflictPreview: preview,
        importRunId: input.data.importRunId,
        decisionCount: decisions.length,
      });
    } catch (error) {
      if (error instanceof CsvSourceError || error instanceof XmlSourceError) {
        response.status(422).json({ code: error.code, message: error.message });
        return;
      }
      response.status(409).json({
        code: 'CONFLICT_PREVIEW_OUTDATED',
        message:
          'Konfliktgrundlaget kunne ikke genopbygges. Kontrollér fil, forbindelser og gemte matchvalg igen.',
      });
    }
  });

  router.post('/import/conflict-decisions', async (request, response) => {
    const actor = authenticatedUser(response);
    if (!actor) {
      response.status(401).json({ code: 'AUTHENTICATION_REQUIRED' });
      return;
    }
    if (!dependencies.saveConflictDecision) {
      response.status(503).json({ code: 'CONFLICT_DECISIONS_UNAVAILABLE' });
      return;
    }
    if (
      !dependencies.listLatestMatchDecisions ||
      !dependencies.loadConflictDestinationSnapshots
    ) {
      response.status(503).json({ code: 'CONFLICT_PREVIEW_UNAVAILABLE' });
      return;
    }
    const input = conflictDecisionRequestSchema.safeParse(request.body);
    if (!input.success) {
      response.status(422).json({ code: 'INVALID_CONFLICT_DECISION_REQUEST' });
      return;
    }

    try {
      const { preview } = await authoritativeConflictPreview(
        input.data,
        actor.userId,
        dependencies,
      );
      const item = preview.items.find(
        (candidate) =>
          candidate.candidateKey === input.data.decision.candidateKey &&
          candidate.sourceVariantIndex ===
            input.data.decision.sourceVariantIndex,
      );
      const comparison = item?.comparisons.find(
        (candidate) => candidate.field === input.data.decision.field,
      );
      if (
        !item ||
        item.status !== 'compare-existing' ||
        !item.destination ||
        !comparison
      ) {
        response.status(409).json({ code: 'CONFLICT_DECISION_OUTDATED' });
        return;
      }
      const decision = recordConflictDecision(
        comparison,
        {
          action: input.data.decision.action,
          note: input.data.decision.note,
        },
        {
          decisionId: input.data.decision.decisionId,
          importRunId: input.data.importRunId,
          candidateKey: item.candidateKey,
          sourceVariantIndex: item.sourceVariantIndex,
          destination: item.destination,
          actorUserId: actor.userId,
          decidedAt: new Date().toISOString(),
        },
      );
      const saved = await dependencies.saveConflictDecision(decision);
      response.status(201).json({ decision: saved });
    } catch (error) {
      if (error instanceof CsvSourceError || error instanceof XmlSourceError) {
        response.status(422).json({ code: error.code, message: error.message });
        return;
      }
      response.status(409).json({
        code: 'CONFLICT_DECISION_REJECTED',
        message:
          'Konfliktvalget kunne ikke gemmes mod det aktuelle grundlag. Kontrollér konflikterne igen.',
      });
    }
  });

  router.post('/import/change-plan-preview', async (request, response) => {
    const actor = authenticatedUser(response);
    if (!actor) {
      response.status(401).json({ code: 'AUTHENTICATION_REQUIRED' });
      return;
    }
    if (!dependencies.listLatestConflictDecisions) {
      response.status(503).json({ code: 'CHANGE_PLAN_PREVIEW_UNAVAILABLE' });
      return;
    }
    const input = conflictPreviewRequestSchema.safeParse(request.body);
    if (!input.success) {
      response
        .status(422)
        .json({ code: 'INVALID_CHANGE_PLAN_PREVIEW_REQUEST' });
      return;
    }

    try {
      const { plan, excludedNewVariantCount } = await authoritativeChangePlan(
        input.data,
        actor.userId,
        dependencies,
      );
      response.json({
        changePlanPreview: plan,
        approvalBasisFingerprint:
          calculateChangePlanApprovalBasisFingerprint(plan),
        excludedNewVariantCount,
      });
    } catch (error) {
      if (error instanceof CsvSourceError || error instanceof XmlSourceError) {
        response.status(422).json({ code: error.code, message: error.message });
        return;
      }
      console.error('Change-plan preview could not be rebuilt.', error);
      response.status(409).json({
        code: 'CHANGE_PLAN_PREVIEW_OUTDATED',
        message:
          'De gemte valg kunne ikke bruges til den aktuelle plan. Genindlæs datakonflikterne og kontrollér valgene igen.',
      });
    }
  });

  router.post('/import/change-plan-approvals', async (request, response) => {
    const actor = authenticatedUser(response);
    if (!actor) {
      response.status(401).json({ code: 'AUTHENTICATION_REQUIRED' });
      return;
    }
    if (!dependencies.saveApprovedChangePlan) {
      response.status(503).json({ code: 'CHANGE_PLAN_APPROVAL_UNAVAILABLE' });
      return;
    }
    const input = changePlanApprovalRequestSchema.safeParse(request.body);
    if (!input.success) {
      response
        .status(422)
        .json({ code: 'INVALID_CHANGE_PLAN_APPROVAL_REQUEST' });
      return;
    }

    try {
      const { plan } = await authoritativeChangePlan(
        input.data,
        actor.userId,
        dependencies,
      );
      if (
        calculateChangePlanApprovalBasisFingerprint(plan) !==
        input.data.expectedApprovalBasisFingerprint
      ) {
        response.status(409).json({
          code: 'CHANGE_PLAN_APPROVAL_OUTDATED',
          message:
            'Ændringsgrundlaget har ændret sig. Vis ændringsplanen igen før godkendelse.',
        });
        return;
      }
      const approval = approveChangePlan(
        plan,
        {
          confirmed: input.data.approval.confirmed,
          note: input.data.approval.note,
        },
        {
          approvalId: input.data.approval.approvalId,
          actorUserId: actor.userId,
          approvedAt: new Date().toISOString(),
        },
      );
      const saved = await dependencies.saveApprovedChangePlan(plan, approval);
      response.status(201).json({ approval: saved });
    } catch (error) {
      if (error instanceof CsvSourceError || error instanceof XmlSourceError) {
        response.status(422).json({ code: error.code, message: error.message });
        return;
      }
      response.status(409).json({
        code: 'CHANGE_PLAN_APPROVAL_REJECTED',
        message:
          'Ændringsplanen kunne ikke godkendes mod de aktuelle data og gemte valg.',
      });
    }
  });

  return router;
}

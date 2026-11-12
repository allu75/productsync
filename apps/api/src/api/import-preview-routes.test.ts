import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import { compareField } from '../conflicts/field-comparison.js';
import { recordConflictDecision } from '../conflicts/conflict-decision.js';

const servers: Server[] = [];

afterEach(async () => {
  await Promise.all(
    servers
      .splice(0)
      .map(
        (server) =>
          new Promise<void>((resolve, reject) =>
            server.close((error) => (error ? reject(error) : resolve())),
          ),
      ),
  );
});

async function startApi(
  authenticated: boolean,
  withMatchTargets = false,
  withConflictPreview = false,
  createNew = false,
) {
  const automaticMatchSnapshot = {
    candidateKey: 'group:FAMILY-1',
    sourceVariantIndex: 0,
    sourceRecordIndex: 0,
    status: 'unmatched' as const,
    reason: 'NO_IDENTIFIER_MATCH' as const,
    destination: null,
    candidates: [],
    normalizedIdentifiers: {
      ean: '5701234567898',
      sku: 'ITEM-1',
      eanValidation: 'valid' as const,
    },
  };
  const app = createApp({
    importPreview:
      withMatchTargets || withConflictPreview
        ? {
            productCreationDefaults: {
              languageId: 1,
              shopId: 1,
              categoryId: 2,
              taxRulesGroupId: 0,
            },
            loadMatchTargets: vi.fn().mockResolvedValue({
              productsScanned: 2,
              destinations: [
                {
                  productId: 20,
                  variantId: 31,
                  ean: null,
                  sku: 'ITEM-1',
                  productName: 'Protective gear',
                  variantLabel: 'Farve: Blue',
                  active: false,
                },
              ],
            }),
            ...(withConflictPreview
              ? {
                  listLatestMatchDecisions: vi.fn().mockResolvedValue([
                    {
                      decisionId: 'decision-1',
                      importRunId: 'import-1',
                      candidateKey: 'group:FAMILY-1',
                      sourceVariantIndex: 0,
                      sourceRecordIndex: 0,
                      actorUserId: 'operator-1',
                      decidedAt: '2026-11-05T19:00:00.000Z',
                      action: createNew
                        ? ('create-new' as const)
                        : ('select-existing' as const),
                      destination: createNew
                        ? null
                        : { productId: 20, variantId: 31 },
                      note: null,
                      automaticMatchSnapshot,
                    },
                  ]),
                  loadConflictDestinationSnapshots: vi.fn().mockResolvedValue([
                    {
                      destination: { productId: 20, variantId: 31 },
                      ean: null,
                      purchasePrice: '249.950000',
                      weightGrams: 700,
                    },
                  ]),
                  saveConflictDecision: vi.fn(async (decision) => decision),
                  listLatestConflictDecisions: vi.fn().mockResolvedValue(
                    createNew
                      ? []
                      : [
                          recordConflictDecision(
                            compareField({
                              field: 'ean',
                              existingValue: null,
                              supplierValue: '5701234567898',
                              matchAssurance: 'manual-confirmed',
                            }),
                            { action: 'keep-existing', note: null },
                            {
                              decisionId: 'conflict-ean-1',
                              importRunId: 'import-1',
                              candidateKey: 'group:FAMILY-1',
                              sourceVariantIndex: 0,
                              destination: { productId: 20, variantId: 31 },
                              actorUserId: 'operator-1',
                              decidedAt: '2026-11-06T10:00:00.000Z',
                            },
                          ),
                          recordConflictDecision(
                            compareField({
                              field: 'weightGrams',
                              existingValue: 700,
                              supplierValue: 780,
                              matchAssurance: 'manual-confirmed',
                            }),
                            { action: 'use-supplier', note: null },
                            {
                              decisionId: 'conflict-weight-1',
                              importRunId: 'import-1',
                              candidateKey: 'group:FAMILY-1',
                              sourceVariantIndex: 0,
                              destination: { productId: 20, variantId: 31 },
                              actorUserId: 'operator-1',
                              decidedAt: '2026-11-06T10:01:00.000Z',
                            },
                          ),
                        ],
                  ),
                  saveApprovedChangePlan: vi.fn(
                    async (_plan, approval) => approval,
                  ),
                }
              : {}),
          }
        : true,
    authenticationApi: {
      login: vi.fn(),
      logout: vi.fn(),
      secureCookies: false,
      authenticate: vi.fn().mockResolvedValue(
        authenticated
          ? {
              userId: 'operator-1',
              email: 'operator@example.com',
              role: 'operator',
            }
          : null,
      ),
    },
  });
  const server = app.listen(0, '127.0.0.1');
  servers.push(server);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const { port } = server.address() as AddressInfo;
  return `http://127.0.0.1:${port}`;
}

describe('import preview HTTP API', () => {
  it('returns a bounded CSV preview without persistence', async () => {
    const baseUrl = await startApi(true);
    const response = await fetch(`${baseUrl}/api/import/preview`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `productsync_session=${'a'.repeat(43)}`,
      },
      body: JSON.stringify({
        sourceName: 'supplier.csv',
        format: 'csv',
        delimiter: 'semicolon',
        content: 'sku;name\nA-1;Hjul\nA-2;Deck',
      }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      preview: {
        sourceName: 'supplier.csv',
        format: 'csv',
        discoveredFields: ['sku', 'name'],
        distinctValues: { sku: ['A-1', 'A-2'], name: ['Hjul', 'Deck'] },
        recordCount: 2,
        truncated: false,
      },
    });
  });

  it('returns an understandable XML parsing error', async () => {
    const baseUrl = await startApi(true);
    const response = await fetch(`${baseUrl}/api/import/preview`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `productsync_session=${'a'.repeat(43)}`,
      },
      body: JSON.stringify({
        sourceName: 'supplier.xml',
        format: 'xml',
        recordPath: 'catalog.product',
        content: '<catalog><item><sku>A-1</sku></item></catalog>',
      }),
    });
    expect(response.status).toBe(422);
    await expect(response.json()).resolves.toMatchObject({
      code: 'XML_RECORD_PATH_NOT_FOUND',
    });
  });

  it('requires an authenticated session', async () => {
    const baseUrl = await startApi(false);
    const response = await fetch(`${baseUrl}/api/import/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect(response.status).toBe(401);
  });

  it('previews field connections through the mapping engine', async () => {
    const baseUrl = await startApi(true, true);
    const response = await fetch(`${baseUrl}/api/import/mapping-preview`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `productsync_session=${'a'.repeat(43)}`,
      },
      body: JSON.stringify({
        sourceName: 'supplier.csv',
        format: 'csv',
        delimiter: 'semicolon',
        content:
          'parent;sku;cost;colour;size;stock\nFAMILY-1; ITEM-1 ;249,95;Blue;M;limited',
        mappings: [
          { sourceField: 'parent', target: 'group.externalGroupReference' },
          { sourceField: 'sku', target: 'variant.supplierSku' },
          { sourceField: 'cost', target: 'variant.purchasePriceDkk' },
          { sourceField: 'colour', target: 'variant.attributeColour' },
          { sourceField: 'size', target: 'variant.attributeSize' },
          {
            sourceField: 'stock',
            target: 'variant.supplierStockStatus',
            stockStatusRules: [
              { sourceValue: 'limited', targetStatus: 'limited' },
            ],
          },
        ],
      }),
    });
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      mappingPreview: {
        success: true,
        recordCount: 1,
        fieldErrorCount: 0,
        profileDocument: {
          source: { format: 'csv', delimiter: 'semicolon' },
          groupingSourceField: 'parent',
          mappings: expect.arrayContaining([
            expect.objectContaining({
              sourceField: 'stock',
              target: {
                kind: 'field',
                field: 'variant.supplierStock.status',
              },
              transformations: expect.arrayContaining([
                expect.objectContaining({ kind: 'map-stock-status' }),
              ]),
            }),
          ]),
        },
        normalizedPreview: {
          candidateCount: 1,
          issueCount: 0,
          truncated: false,
          candidates: [
            {
              candidateKey: 'group:FAMILY-1',
              requiresManualGrouping: false,
              product: {
                externalGroupReference: 'FAMILY-1',
                variants: [
                  {
                    supplierSku: 'ITEM-1',
                    attributes: [
                      { name: 'Farve', value: 'Blue', unit: null },
                      { name: 'Størrelse', value: 'M', unit: null },
                    ],
                    purchasePrice: {
                      decimalAmount: '249.95',
                      currency: 'DKK',
                      taxBasis: 'unknown',
                    },
                    supplierStock: expect.objectContaining({
                      status: 'limited',
                    }),
                  },
                ],
              },
            },
          ],
        },
        matchingPreview: {
          status: 'ready',
          productsScanned: 2,
          destinationsTruncated: false,
          destinations: [
            expect.objectContaining({
              productId: 20,
              variantId: 31,
              productName: 'Protective gear',
            }),
          ],
          variants: [
            expect.objectContaining({
              candidateKey: 'group:FAMILY-1',
              status: 'safe-sku',
              reason: 'SKU_UNIQUE',
              destination: expect.objectContaining({
                productId: 20,
                variantId: 31,
              }),
            }),
          ],
        },
        records: [
          {
            fields: [
              { result: { success: true, value: 'FAMILY-1' } },
              { result: { success: true, value: 'ITEM-1' } },
              { result: { success: true, value: '249.95' } },
              {
                target: {
                  kind: 'named-value',
                  field: 'variant.attribute',
                  name: 'Farve',
                  unit: null,
                },
                result: { success: true, value: 'Blue' },
              },
              {
                target: {
                  kind: 'named-value',
                  field: 'variant.attribute',
                  name: 'Størrelse',
                  unit: null,
                },
                result: { success: true, value: 'M' },
              },
              {
                target: {
                  kind: 'field',
                  field: 'variant.supplierStock.status',
                },
                result: { success: true, value: 'limited' },
              },
            ],
          },
        ],
      },
    });
  });

  it('builds a write-free conflict preview from stored choices and fresh snapshots', async () => {
    const baseUrl = await startApi(true, false, true);
    const response = await fetch(`${baseUrl}/api/import/conflict-preview`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `productsync_session=${'a'.repeat(43)}`,
      },
      body: JSON.stringify({
        importRunId: 'import-1',
        sourceName: 'supplier.csv',
        format: 'csv',
        delimiter: 'semicolon',
        content:
          'parent;sku;ean;cost;weight;stock\nFAMILY-1;ITEM-1;5701234567898;249,95;780;available',
        mappings: [
          { sourceField: 'parent', target: 'group.externalGroupReference' },
          { sourceField: 'sku', target: 'variant.supplierSku' },
          { sourceField: 'ean', target: 'variant.ean' },
          { sourceField: 'cost', target: 'variant.purchasePriceDkk' },
          { sourceField: 'weight', target: 'variant.weightGrams' },
          {
            sourceField: 'stock',
            target: 'variant.supplierStockStatus',
            stockStatusRules: [
              { sourceValue: 'available', targetStatus: 'available' },
            ],
          },
        ],
      }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      importRunId: 'import-1',
      decisionCount: 1,
      conflictPreview: {
        comparisonCount: 4,
        reviewCount: 2,
        blockedCount: 0,
        items: [
          {
            decisionId: 'decision-1',
            status: 'compare-existing',
            comparisons: [
              expect.objectContaining({
                field: 'ean',
                outcome: 'explicit-approval',
              }),
              expect.objectContaining({
                field: 'purchasePrice',
                outcome: 'unchanged',
              }),
              expect.objectContaining({
                field: 'weightGrams',
                outcome: 'review',
              }),
              expect.objectContaining({
                field: 'supplierStock',
                outcome: 'informational',
              }),
            ],
          },
        ],
      },
    });
  });

  it('stores an allowed conflict choice against the authoritative snapshot', async () => {
    const baseUrl = await startApi(true, false, true);
    const response = await fetch(`${baseUrl}/api/import/conflict-decisions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `productsync_session=${'a'.repeat(43)}`,
      },
      body: JSON.stringify({
        importRunId: 'import-1',
        sourceName: 'supplier.csv',
        format: 'csv',
        delimiter: 'semicolon',
        content:
          'parent;sku;ean;cost;weight;stock\nFAMILY-1;ITEM-1;5701234567898;249,95;780;available',
        mappings: [
          { sourceField: 'parent', target: 'group.externalGroupReference' },
          { sourceField: 'sku', target: 'variant.supplierSku' },
          { sourceField: 'ean', target: 'variant.ean' },
          { sourceField: 'cost', target: 'variant.purchasePriceDkk' },
          { sourceField: 'weight', target: 'variant.weightGrams' },
          {
            sourceField: 'stock',
            target: 'variant.supplierStockStatus',
            stockStatusRules: [
              { sourceValue: 'available', targetStatus: 'available' },
            ],
          },
        ],
        decision: {
          decisionId: 'conflict-choice-1',
          candidateKey: 'group:FAMILY-1',
          sourceVariantIndex: 0,
          field: 'weightGrams',
          action: 'use-supplier',
          note: 'Leverandørens nye vægt er kontrolleret.',
        },
      }),
    });

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      decision: {
        decisionId: 'conflict-choice-1',
        importRunId: 'import-1',
        candidateKey: 'group:FAMILY-1',
        sourceVariantIndex: 0,
        destination: { productId: 20, variantId: 31 },
        actorUserId: 'operator-1',
        field: 'weightGrams',
        action: 'use-supplier',
        selectedValue: 780,
        comparisonSnapshot: {
          existingValue: 700,
          supplierValue: 780,
          outcome: 'review',
        },
      },
    });
  });

  it('builds a write-free change plan from fresh values and saved choices', async () => {
    const baseUrl = await startApi(true, false, true);
    const response = await fetch(`${baseUrl}/api/import/change-plan-preview`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `productsync_session=${'a'.repeat(43)}`,
      },
      body: JSON.stringify({
        importRunId: 'import-1',
        sourceName: 'supplier.csv',
        format: 'csv',
        delimiter: 'semicolon',
        content:
          'parent;sku;ean;cost;weight;stock\nFAMILY-1;ITEM-1;5701234567898;249,95;780;available',
        mappings: [
          { sourceField: 'parent', target: 'group.externalGroupReference' },
          { sourceField: 'sku', target: 'variant.supplierSku' },
          { sourceField: 'ean', target: 'variant.ean' },
          { sourceField: 'cost', target: 'variant.purchasePriceDkk' },
          { sourceField: 'weight', target: 'variant.weightGrams' },
          {
            sourceField: 'stock',
            target: 'variant.supplierStockStatus',
            stockStatusRules: [
              { sourceValue: 'available', targetStatus: 'available' },
            ],
          },
        ],
      }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      excludedNewVariantCount: 0,
      approvalBasisFingerprint: expect.stringMatching(/^[0-9a-f]{64}$/),
      changePlanPreview: {
        status: 'ready-for-approval',
        updates: [
          {
            decisionId: 'conflict-weight-1',
            field: 'weightGrams',
            expectedExistingValue: 700,
            newValue: 780,
          },
        ],
        summary: {
          fieldChanges: 1,
          keptExisting: 1,
          unchangedFields: 1,
          informationalFields: 1,
        },
        blockers: [],
      },
    });
  });

  it('groups create-new variants into one restrictive draft product', async () => {
    const baseUrl = await startApi(true, false, true, true);
    const response = await fetch(`${baseUrl}/api/import/change-plan-preview`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `productsync_session=${'a'.repeat(43)}`,
      },
      body: JSON.stringify({
        importRunId: 'import-1',
        sourceName: 'supplier.csv',
        format: 'csv',
        delimiter: 'semicolon',
        content: 'parent;sku;title\nFAMILY-1;ITEM-1;Protective gear',
        mappings: [
          { sourceField: 'parent', target: 'group.externalGroupReference' },
          { sourceField: 'sku', target: 'variant.supplierSku' },
          { sourceField: 'title', target: 'variant.name' },
        ],
      }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      excludedNewVariantCount: 0,
      changePlanPreview: {
        creations: [
          {
            candidateKey: 'group:FAMILY-1',
            sourceVariantIndexes: [0],
            activation: 'inactive',
            visibility: 'none',
            availableForOrder: false,
            plan: {
              reference: 'FAMILY-1',
              name: 'Protective gear',
              linkRewrite: 'protective-gear',
              productType: 'standard',
            },
          },
        ],
        summary: { newProducts: 1, affectedVariants: 1 },
      },
    });
  });

  it('rebuilds and stores an explicitly approved plan without execution', async () => {
    const baseUrl = await startApi(true, false, true);
    const source = {
      importRunId: 'import-1',
      sourceName: 'supplier.csv',
      format: 'csv',
      delimiter: 'semicolon',
      content:
        'parent;sku;ean;cost;weight;stock\nFAMILY-1;ITEM-1;5701234567898;249,95;780;available',
      mappings: [
        { sourceField: 'parent', target: 'group.externalGroupReference' },
        { sourceField: 'sku', target: 'variant.supplierSku' },
        { sourceField: 'ean', target: 'variant.ean' },
        { sourceField: 'cost', target: 'variant.purchasePriceDkk' },
        { sourceField: 'weight', target: 'variant.weightGrams' },
        {
          sourceField: 'stock',
          target: 'variant.supplierStockStatus',
          stockStatusRules: [
            { sourceValue: 'available', targetStatus: 'available' },
          ],
        },
      ],
    };
    const previewResponse = await fetch(
      `${baseUrl}/api/import/change-plan-preview`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `productsync_session=${'a'.repeat(43)}`,
        },
        body: JSON.stringify(source),
      },
    );
    const previewBody = (await previewResponse.json()) as {
      approvalBasisFingerprint: string;
    };

    const response = await fetch(
      `${baseUrl}/api/import/change-plan-approvals`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `productsync_session=${'a'.repeat(43)}`,
        },
        body: JSON.stringify({
          ...source,
          expectedApprovalBasisFingerprint:
            previewBody.approvalBasisFingerprint,
          approval: {
            approvalId: 'approval-1',
            confirmed: true,
            note: 'Kontrolleret af medarbejderen.',
          },
        }),
      },
    );

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      approval: {
        approvalId: 'approval-1',
        actorUserId: 'operator-1',
        importRunId: 'import-1',
        note: 'Kontrolleret af medarbejderen.',
        planSnapshot: { status: 'ready-for-approval' },
      },
    });
  });

  it('rejects a supplier action that the fresh field policy forbids', async () => {
    const baseUrl = await startApi(true, false, true);
    const response = await fetch(`${baseUrl}/api/import/conflict-decisions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `productsync_session=${'a'.repeat(43)}`,
      },
      body: JSON.stringify({
        importRunId: 'import-1',
        sourceName: 'supplier.csv',
        format: 'csv',
        delimiter: 'semicolon',
        content:
          'parent;sku;ean;cost;weight;stock\nFAMILY-1;ITEM-1;5701234567898;249,95;780;available',
        mappings: [
          { sourceField: 'parent', target: 'group.externalGroupReference' },
          { sourceField: 'sku', target: 'variant.supplierSku' },
          { sourceField: 'ean', target: 'variant.ean' },
          { sourceField: 'cost', target: 'variant.purchasePriceDkk' },
          { sourceField: 'weight', target: 'variant.weightGrams' },
          {
            sourceField: 'stock',
            target: 'variant.supplierStockStatus',
            stockStatusRules: [
              { sourceValue: 'available', targetStatus: 'available' },
            ],
          },
        ],
        decision: {
          decisionId: 'conflict-choice-2',
          candidateKey: 'group:FAMILY-1',
          sourceVariantIndex: 0,
          field: 'supplierStock',
          action: 'use-supplier',
          note: null,
        },
      }),
    });

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      code: 'CONFLICT_DECISION_REJECTED',
    });
  });
});

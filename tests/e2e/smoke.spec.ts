import { expect, test } from '@playwright/test';

const captureReportScreenshots = process.env.REPORT_SCREENSHOTS === '1';

test('shows the ProductSync login', async ({ page }) => {
  await page.route('**/api/auth/session', async (route) => {
    await route.fulfill({ status: 401, body: '' });
  });
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'ProductSync' }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Log ind' })).toBeVisible();
  await expect(page.getByLabel('E-mail')).toBeVisible();
  await expect(page.getByLabel('Adgangskode')).toBeVisible();
});

test('shows the administrator user list', async ({ page }) => {
  const users = [
    {
      userId: 'admin-1',
      email: 'admin@example.com',
      role: 'admin',
      active: true,
      createdAt: '2026-11-03T18:00:00.000Z',
      updatedAt: '2026-11-03T18:00:00.000Z',
    },
  ];
  await page.route('**/api/auth/session', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        user: {
          userId: 'admin-1',
          email: 'admin@example.com',
          role: 'admin',
        },
      }),
    });
  });
  await page.route('**/api/admin/users', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        users,
      }),
    });
  });
  await page.route('**/api/admin/users/*/status', async (route) => {
    const target = users.find((entry) => entry.userId === 'operator-1');
    if (!target) {
      await route.fulfill({ status: 404, body: '' });
      return;
    }
    target.active = false;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ user: target }),
    });
  });
  await page.route('**/api/admin/users', async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const created = {
      userId: 'operator-1',
      email: 'operator@example.com',
      role: 'operator',
      active: true,
      createdAt: '2026-11-03T19:00:00.000Z',
      updatedAt: '2026-11-03T19:00:00.000Z',
    } as const;
    users.push(created);
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({ user: created }),
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Brugere' }).click();
  await expect(page.getByRole('heading', { name: 'Brugere' })).toBeVisible();
  const userTable = page.getByRole('table');
  await expect(
    userTable.getByText('admin@example.com', { exact: true }),
  ).toBeVisible();
  await expect(userTable.getByText('Aktiv', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Opret bruger' }).click();
  await page.getByLabel('E-mail', { exact: true }).fill('operator@example.com');
  await page.getByLabel('Adgangskode', { exact: true }).fill('long-password');
  await page.getByLabel('Gentag adgangskode').fill('long-password');
  await page.getByRole('button', { name: 'Opret konto' }).click();
  await expect(
    userTable.getByText('operator@example.com', { exact: true }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Deaktivér' }).click();
  await expect(
    page.getByRole('heading', { name: 'Deaktivér bruger?' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Ja, deaktivér bruger' }).click();
  await expect(
    userTable.getByText('Deaktiveret', { exact: true }),
  ).toBeVisible();
});

test('prepares and explicitly starts an approved synchronization', async ({
  page,
}) => {
  let executionRequested = false;
  let preparedRunId = '';
  let retryPreparedRunId = '';
  await page.route('**/api/auth/session', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        user: {
          userId: 'operator-1',
          email: 'operator@example.com',
          role: 'operator',
        },
      }),
    });
  });
  await page.route('**/api/change-plans', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        plans: [
          {
            planId: 'plan-approved-1',
            importRunId: 'import-1',
            status: 'ready-for-approval',
            approvedAt: '2026-11-06T12:00:00.000Z',
            note: 'Gennemgået med leverandørfilen.',
            fieldChanges: 1,
            creations: 0,
            blockers: 0,
          },
        ],
      }),
    });
  });
  await page.route('**/api/sync-runs', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        runs: [
          {
            runId: 'historic-run-1',
            planId: 'historic-plan-1',
            initiatedByUserId: 'operator-1',
            retryOfRunId: null,
            status: 'completed',
            preparedAt: '2026-11-05T12:00:00.000Z',
            startedAt: '2026-11-05T12:01:00.000Z',
            completedAt: '2026-11-05T12:02:00.000Z',
            summary: {
              totalActions: 2,
              pendingActions: 0,
              succeededActions: 2,
              blockedActions: 0,
              failedActions: 0,
            },
          },
          {
            runId: 'historic-partial-1',
            planId: 'historic-plan-partial-1',
            initiatedByUserId: 'operator-1',
            retryOfRunId: null,
            status: 'partially-failed',
            preparedAt: '2026-11-05T13:00:00.000Z',
            startedAt: '2026-11-05T13:01:00.000Z',
            completedAt: '2026-11-05T13:02:00.000Z',
            summary: {
              totalActions: 2,
              pendingActions: 0,
              succeededActions: 1,
              blockedActions: 0,
              failedActions: 1,
            },
          },
        ],
      }),
    });
  });
  await page.route(
    '**/api/change-plans/plan-approved-1/prepare',
    async (route) => {
      const request = route.request();
      const body = request.postDataJSON() as {
        confirm: boolean;
        requestId: string;
      };
      expect(body.confirm).toBe(true);
      expect(body.requestId).toBeTruthy();
      preparedRunId = body.requestId;
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          run: {
            runId: body.requestId,
            planId: 'plan-approved-1',
            status: 'prepared',
            summary: { totalActions: 1 },
          },
        }),
      });
    },
  );
  await page.route('**/api/sync-runs/*/execute', async (route) => {
    executionRequested = true;
    expect(route.request().postDataJSON()).toEqual({ confirm: true });
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        run: {
          runId: route.request().url().includes(retryPreparedRunId)
            ? retryPreparedRunId
            : preparedRunId,
          status: 'completed',
          summary: {
            totalActions: 1,
            pendingActions: 0,
            succeededActions: 1,
            blockedActions: 0,
            failedActions: 0,
          },
        },
      }),
    });
  });
  await page.route(
    '**/api/sync-runs/historic-partial-1/retry',
    async (route) => {
      const body = route.request().postDataJSON() as {
        confirm: boolean;
        requestId: string;
      };
      expect(body.confirm).toBe(true);
      retryPreparedRunId = body.requestId;
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          run: {
            runId: body.requestId,
            planId: 'historic-plan-partial-1',
            status: 'prepared',
            retryOfRunId: 'historic-partial-1',
            summary: { totalActions: 1 },
          },
        }),
      });
    },
  );

  await page.goto('/');
  await page.getByRole('button', { name: 'Synkroniseringer' }).click();
  await expect(
    page.getByRole('heading', { name: 'Synkroniseringer' }),
  ).toBeVisible();
  await expect(page.getByText('plan-approved-1')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Godkendt' })).toBeVisible();
  const history = page.getByLabel('Personlig kørselshistorik');
  await expect(
    page.getByRole('heading', { name: 'Din kørselshistorik' }),
  ).toBeVisible();
  await expect(history.getByText('historic-plan-1')).toBeVisible();
  await expect(history.getByText('2 af 2 gennemført')).toBeVisible();
  await expect(history.getByText('1 af 2 gennemført')).toBeVisible();
  await page.getByRole('button', { name: 'Forbered kørsel' }).click();
  await expect(
    page.getByText(
      'Den bliver kun lagt klar. Den startes ikke, og PrestaShop ændres ikke.',
    ),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Bekræft og forbered' }).click();
  await expect(page.getByText('Kørsel forberedt')).toBeVisible();
  await expect(page.getByText('1 handling')).toBeVisible();
  expect(executionRequested).toBe(false);
  await page.getByRole('button', { name: 'Start synkronisering' }).click();
  await expect(
    page.getByText('Dette udfører de godkendte ændringer.', { exact: false }),
  ).toBeVisible();
  expect(executionRequested).toBe(false);
  await page.getByRole('button', { name: 'Ja, start synkronisering' }).click();
  await expect(page.getByText('Kørsel afsluttet')).toBeVisible();
  await expect(
    page.getByText('1 gennemført · 0 ikke gennemført'),
  ).toBeVisible();
  expect(executionRequested).toBe(true);
  await history
    .getByRole('button', { name: 'Forbered sikkert genforsøg' })
    .click();
  await expect(
    history.getByText('1 gennemførte handlinger gentages ikke.', {
      exact: false,
    }),
  ).toBeVisible();
  await history.getByRole('button', { name: 'Bekræft og forbered' }).click();
  await expect(history.getByText('Genforsøg forberedt')).toBeVisible();
  await expect(
    history.getByText('1 tidligere ikke-gennemførte handlinger.', {
      exact: false,
    }),
  ).toBeVisible();
  if (captureReportScreenshots) {
    await history.screenshot({
      path: 'docs/report/figures/figur-8-3-selektivt-genforsoeg.png',
    });
  }
  await history.getByRole('button', { name: 'Start genforsøg' }).click();
  await expect(
    history.getByText(
      'Kun tidligere blokerede eller fejlede handlinger udføres. Det kan ændre testdata i PrestaShop.',
      { exact: true },
    ),
  ).toBeVisible();
  await history.getByRole('button', { name: 'Ja, start genforsøg' }).click();
  await expect(history.getByText('Genforsøg afsluttet')).toBeVisible();
});

test('previews a CSV file without importing it', async ({ page }) => {
  if (captureReportScreenshots) {
    await page.setViewportSize({ width: 1800, height: 1200 });
  }
  await page.route('**/api/auth/session', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        user: {
          userId: 'operator-1',
          email: 'operator@example.com',
          role: 'operator',
        },
      }),
    });
  });
  await page.route('**/api/import/preview', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        preview: {
          sourceName: 'supplier.csv',
          format: 'csv',
          discoveredFields: ['sku', 'name', 'colour', 'size', 'stock_status'],
          distinctValues: {
            sku: ['A-1', 'A-2'],
            name: ['Hjul', 'Deck'],
            colour: ['Blue', 'Red'],
            size: ['M', 'L'],
            stock_status: ['available', 'limited'],
          },
          recordCount: 2,
          records: [
            {
              recordIndex: 0,
              location: { kind: 'csv-row', rowNumber: 2 },
              values: {
                sku: 'A-1',
                name: 'Hjul',
                colour: 'Blue',
                size: 'M',
                stock_status: 'available',
              },
            },
            {
              recordIndex: 1,
              location: { kind: 'csv-row', rowNumber: 3 },
              values: {
                sku: 'A-2',
                name: 'Deck',
                colour: 'Red',
                size: 'L',
                stock_status: 'limited',
              },
            },
          ],
          truncated: false,
        },
      }),
    });
  });
  await page.route('**/api/import/mapping-preview', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        mappingPreview: {
          success: true,
          sourceName: 'supplier.csv',
          recordCount: 2,
          fieldErrorCount: 0,
          profileDocument: {
            source: { format: 'csv', delimiter: 'semicolon' },
            groupingSourceField: null,
            mappings: [
              {
                sourceField: 'sku',
                target: { kind: 'field', field: 'variant.supplierSku' },
                transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
              },
            ],
          },
          normalizedPreview: {
            candidateCount: 1,
            issueCount: 0,
            truncated: false,
            candidates: [
              {
                candidateKey: 'group:FAMILY-10',
                requiresManualGrouping: false,
                issues: [],
                product: {
                  externalGroupReference: 'FAMILY-10',
                  name: null,
                  variants: [
                    {
                      sourceRecordIndex: 0,
                      supplierSku: captureReportScreenshots
                        ? 'DEMO-19'
                        : 'ITEM-10-BLUE',
                      ean: '5701234567898',
                      name: 'Protective gear, blue',
                      attributes: [
                        { name: 'Farve', value: 'Blue', unit: null },
                        { name: 'Størrelse', value: 'M', unit: null },
                      ],
                      dimensions: { weightGrams: 780 },
                      purchasePrice: {
                        decimalAmount: '249.95',
                        currency: 'DKK',
                        taxBasis: 'unknown',
                      },
                      supplierStock: { status: 'available' },
                    },
                    {
                      sourceRecordIndex: 1,
                      supplierSku: 'ITEM-10-RED',
                      ean: null,
                      name: 'Protective gear, red',
                      attributes: [
                        { name: 'Farve', value: 'Red', unit: null },
                        { name: 'Størrelse', value: 'L', unit: null },
                      ],
                      dimensions: { weightGrams: 0 },
                      purchasePrice: {
                        decimalAmount: '249.95',
                        currency: 'DKK',
                        taxBasis: 'unknown',
                      },
                      supplierStock: { status: 'limited' },
                    },
                  ],
                },
              },
            ],
          },
          matchingPreview: {
            status: 'ready',
            productsScanned: 21,
            destinations: [
              {
                productId: 20,
                variantId: 31,
                ean: '5701234567898',
                sku: 'ITEM-10-BLUE',
                productName: 'Protective gear',
                variantLabel: 'Farve: Blue, Størrelse: M',
                active: false,
              },
              {
                productId: 19,
                variantId: null,
                ean: null,
                sku: 'DEMO-19',
                productName: 'Demo product',
                variantLabel: null,
                active: true,
              },
            ],
            destinationsTruncated: false,
            variants: [
              {
                candidateKey: 'group:FAMILY-10',
                sourceVariantIndex: 0,
                sourceRecordIndex: 0,
                status: captureReportScreenshots ? 'ambiguous' : 'safe-ean',
                reason: captureReportScreenshots
                  ? 'IDENTIFIERS_DISAGREE'
                  : 'EAN_UNIQUE',
                destination: captureReportScreenshots
                  ? null
                  : {
                      productId: 20,
                      variantId: 31,
                      ean: '5701234567898',
                      sku: 'ITEM-10-BLUE',
                      productName: 'Protective gear',
                      variantLabel: 'Farve: Blue, Størrelse: M',
                      active: false,
                    },
                candidates: captureReportScreenshots
                  ? [
                      {
                        productId: 20,
                        variantId: 31,
                        ean: '5701234567898',
                        sku: 'ITEM-10-BLUE',
                      },
                      {
                        productId: 19,
                        variantId: null,
                        ean: null,
                        sku: 'DEMO-19',
                      },
                    ]
                  : [
                      {
                        productId: 20,
                        variantId: 31,
                        ean: '5701234567898',
                        sku: 'ITEM-10-BLUE',
                      },
                    ],
                normalizedIdentifiers: {
                  ean: '5701234567898',
                  sku: captureReportScreenshots ? 'DEMO-19' : 'ITEM-10-BLUE',
                  eanValidation: 'valid',
                },
              },
              {
                candidateKey: 'group:FAMILY-10',
                sourceVariantIndex: 1,
                sourceRecordIndex: 1,
                status: 'unmatched',
                reason: 'NO_IDENTIFIER_MATCH',
                destination: null,
                candidates: [],
                normalizedIdentifiers: {
                  ean: null,
                  sku: 'ITEM-10-RED',
                  eanValidation: 'missing',
                },
              },
            ],
          },
          records: [
            {
              sourceRecordIndex: 0,
              status: 'ready',
              fields: [
                {
                  sourceField: 'sku',
                  rawValue: 'A-1',
                  result: { success: true, value: 'A-1' },
                },
                {
                  sourceField: 'name',
                  rawValue: 'Hjul',
                  result: { success: true, value: 'Hjul' },
                },
              ],
            },
          ],
        },
      }),
    });
  });
  let savedProfileRequest: Record<string, unknown> | undefined;
  let savedMatchDecisionRequest: Record<string, unknown> | undefined;
  let savedPlanApprovalRequest: Record<string, unknown> | undefined;
  const savedConflictDecisionRequests: Record<string, unknown>[] = [];
  await page.route('**/api/manual-match-decisions', async (route) => {
    savedMatchDecisionRequest = route.request().postDataJSON() as Record<
      string,
      unknown
    >;
    const automaticMatch = savedMatchDecisionRequest.automaticMatch as Record<
      string,
      unknown
    >;
    const command = savedMatchDecisionRequest.command as Record<
      string,
      unknown
    >;
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        decision: {
          decisionId: savedMatchDecisionRequest.decisionId,
          importRunId: savedMatchDecisionRequest.importRunId,
          candidateKey: automaticMatch.candidateKey,
          sourceVariantIndex: automaticMatch.sourceVariantIndex,
          action: command.action,
        },
      }),
    });
  });
  await page.route('**/api/import/conflict-preview', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        importRunId: 'run-1',
        decisionCount: 1,
        conflictPreview: {
          comparisonCount: 4,
          reviewCount: 2,
          blockedCount: 0,
          items: [
            {
              decisionId: 'decision-1',
              candidateKey: 'group:FAMILY-10',
              sourceVariantIndex: 1,
              sourceRecordIndex: 1,
              action: 'select-existing',
              destination: { productId: 20, variantId: 31 },
              status: 'compare-existing',
              comparisons: [
                {
                  field: 'ean',
                  existingValue: '5701234567898',
                  supplierValue: null,
                  outcome: 'unchanged',
                  reason: 'SUPPLIER_VALUE_MISSING',
                  defaultAction: 'keep-existing',
                  allowedActions: ['keep-existing'],
                },
                {
                  field: 'purchasePrice',
                  existingValue: '199.95',
                  supplierValue: '249.95',
                  outcome: 'explicit-approval',
                  reason: 'SEPARATE_APPROVAL_REQUIRED',
                  defaultAction: 'keep-existing',
                  allowedActions: ['keep-existing', 'use-supplier'],
                },
                {
                  field: 'weightGrams',
                  existingValue: 700,
                  supplierValue: 0,
                  outcome: 'review',
                  reason: 'REGULAR_REVIEW_REQUIRED',
                  defaultAction: 'keep-existing',
                  allowedActions: ['keep-existing', 'use-supplier'],
                },
                {
                  field: 'supplierStock',
                  existingValue: null,
                  supplierValue: { status: 'limited', reportedQuantity: null },
                  outcome: 'informational',
                  reason: 'SUPPLIER_STOCK_INFORMATION_ONLY',
                  defaultAction: 'keep-existing',
                  allowedActions: ['keep-existing'],
                },
              ],
            },
          ],
        },
      }),
    });
  });
  await page.route('**/api/import/conflict-decisions', async (route) => {
    const body = route.request().postDataJSON() as Record<string, unknown>;
    const decision = body.decision as Record<string, unknown>;
    savedConflictDecisionRequests.push(body);
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        decision: {
          ...decision,
          importRunId: body.importRunId,
        },
      }),
    });
  });
  await page.route('**/api/import/change-plan-preview', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        excludedNewVariantCount: 1,
        approvalBasisFingerprint: 'a'.repeat(64),
        changePlanPreview: {
          planId: 'preview-plan-1',
          importRunId: 'run-1',
          createdAt: '2026-11-06T12:00:00.000Z',
          status: 'ready-for-approval',
          updates: [
            {
              decisionId: 'conflict-decision-1',
              candidateKey: 'group:FAMILY-10',
              sourceVariantIndex: 1,
              destination: { productId: 20, variantId: 31 },
              field: 'purchasePrice',
              expectedExistingValue: 199.95,
              newValue: 249.95,
            },
          ],
          creations: [],
          blockers: [],
          summary: {
            newProducts: 0,
            updatedProducts: 1,
            affectedVariants: 1,
            fieldChanges: 1,
            keptExisting: 3,
            protectedFields: 0,
            informationalFields: 0,
            unchangedFields: 0,
            ignoredVariants: 1,
            unresolvedConflicts: 0,
          },
        },
      }),
    });
  });
  await page.route('**/api/import/change-plan-approvals', async (route) => {
    savedPlanApprovalRequest = route.request().postDataJSON() as Record<
      string,
      unknown
    >;
    const approval = savedPlanApprovalRequest.approval as Record<
      string,
      unknown
    >;
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        approval: {
          approvalId: approval.approvalId,
          planId: 'authoritative-plan-1',
          importRunId: savedPlanApprovalRequest.importRunId,
          actorUserId: 'operator-1',
          approvedAt: '2026-11-06T12:01:00.000Z',
          note: approval.note,
        },
      }),
    });
  });
  await page.route('**/api/supplier-mapping-profiles', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          profiles: [
            {
              profile: {
                profileId: 'profile-existing',
                name: 'Eksisterende leverandør',
                source: { format: 'csv', delimiter: 'semicolon' },
                groupingSourceField: null,
                mappings: [
                  {
                    sourceField: 'sku',
                    target: { kind: 'field', field: 'variant.supplierSku' },
                    transformations: [
                      { kind: 'trim' },
                      { kind: 'empty-to-null' },
                    ],
                  },
                  {
                    sourceField: 'colour',
                    target: {
                      kind: 'named-value',
                      field: 'variant.attribute',
                      name: 'Farve',
                      unit: null,
                    },
                    transformations: [
                      { kind: 'trim' },
                      { kind: 'empty-to-null' },
                    ],
                  },
                  {
                    sourceField: 'size',
                    target: {
                      kind: 'named-value',
                      field: 'variant.attribute',
                      name: 'Størrelse',
                      unit: null,
                    },
                    transformations: [
                      { kind: 'trim' },
                      { kind: 'empty-to-null' },
                    ],
                  },
                  {
                    sourceField: 'stock_status',
                    target: {
                      kind: 'field',
                      field: 'variant.supplierStock.status',
                    },
                    transformations: [
                      { kind: 'trim' },
                      { kind: 'empty-to-null' },
                      {
                        kind: 'map-stock-status',
                        caseSensitive: false,
                        values: [
                          {
                            sourceValue: 'available',
                            targetStatus: 'available',
                          },
                          { sourceValue: 'limited', targetStatus: 'limited' },
                        ],
                      },
                    ],
                  },
                  {
                    sourceField: 'old_price',
                    target: {
                      kind: 'money',
                      field: 'variant.purchasePrice',
                      currency: 'DKK',
                      taxBasis: 'unknown',
                    },
                    transformations: [
                      {
                        kind: 'parse-decimal',
                        decimalSeparator: 'comma',
                      },
                    ],
                  },
                ],
              },
              version: 1,
              createdByUserId: 'operator-1',
              updatedByUserId: 'operator-1',
              createdAt: '2026-11-04T12:00:00.000Z',
              updatedAt: '2026-11-04T12:00:00.000Z',
            },
          ],
        }),
      });
      return;
    }
    savedProfileRequest = route.request().postDataJSON() as Record<
      string,
      unknown
    >;
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        profile: {
          profile: {
            profileId: 'profile-1',
            ...savedProfileRequest,
          },
          version: 1,
          createdByUserId: 'operator-1',
          updatedByUserId: 'operator-1',
          createdAt: '2026-11-04T12:00:00.000Z',
          updatedAt: '2026-11-04T12:00:00.000Z',
        },
      }),
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Import' }).click();
  await page.getByText('Brug en tidligere opsætning', { exact: false }).click();
  await page
    .getByLabel('Tidligere leverandøropsætning')
    .selectOption('profile-existing');
  await page.getByLabel('CSV- eller XML-fil').setInputFiles({
    name: 'supplier.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('sku;name\nA-1;Hjul\nA-2;Deck'),
  });
  await page.getByRole('button', { name: 'Vis filens indhold' }).click();
  await expect(
    page.getByRole('heading', { name: 'supplier.csv' }),
  ).toBeVisible();
  await expect(page.getByText('2 poster · 5 fundne felter')).toBeVisible();
  await expect(
    page.getByRole('cell', { name: 'Hjul', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(
      'Der er ikke gemt data eller foretaget ændringer i PrestaShop.',
    ),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Fase 2 Forstå data' }),
  ).toBeEnabled();
  await page
    .getByRole('button', { name: 'Fortsæt: forstå leverandørens data' })
    .click();
  await expect(
    page.getByText('ProductSync har foreslået kolonnernes betydning'),
  ).toBeVisible();
  await expect(
    page.getByText('Vis og ret alle 5 kolonner', { exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel('colour')).toHaveValue(
    'variant.attributeColour',
  );
  await expect(page.getByLabel('size')).toHaveValue('variant.attributeSize');
  await expect(page.getByLabel('stock_status')).toHaveValue(
    'variant.supplierStockStatus',
  );
  await expect(page.getByLabel('available betyder')).toHaveValue('available');
  await expect(page.getByLabel('limited betyder')).toHaveValue('limited');
  await expect(
    page.getByText(
      'Eksisterende leverandør version 1 udfyldte 4 feltforbindelser. 1 forventet kolonne mangler i filen: old_price. Kontrollér forbindelserne før næste trin.',
    ),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', {
      name: 'Hvad betyder kolonnerne i denne fil?',
    }),
  ).toBeVisible();
  await expect(
    page.getByText('Kolonnenavnene nedenfor kommer direkte fra supplier.csv', {
      exact: false,
    }),
  ).toBeVisible();
  await expect(
    page.getByText('Kolonne i leverandørfilen').first(),
  ).toBeVisible();
  await expect(
    page.getByText('Eksempelværdi:', { exact: false }).first(),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Godkend forslagene og fortsæt' })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Kolonnerne er kontrolleret' }),
  ).toBeVisible();
  await expect(page.getByText('Klar til næste trin')).toBeVisible();
  await expect(
    page.getByText(
      'ProductSync kunne fortolke alle valgte værdier. Du behøver normalt ikke åbne de tekniske detaljer nedenfor.',
    ),
  ).toBeVisible();
  await expect(
    page.getByRole('columnheader', { name: 'Kildefelt' }),
  ).not.toBeVisible();
  await expect(
    page.getByRole('heading', {
      name: 'Gem kolonnevalgene til næste gang',
    }),
  ).toBeVisible();
  await expect(page.getByText('Valgfrit · Genbrug')).toBeVisible();
  await expect(
    page.getByText('Det er dine valg fra trin 2', { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Sådan bliver produkterne forstået' }),
  ).toBeVisible();
  await expect(page.getByText('Reference: FAMILY-10')).toBeVisible();
  await expect(page.getByText('2 varianter')).toBeVisible();
  await expect(
    page.getByRole('article').getByText('Mangler EAN', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Fase 3 Sammenlign' }),
  ).toBeEnabled();
  await page.getByRole('button', { name: 'Fortsæt til sammenligning' }).click();
  await expect(
    page.getByRole('heading', { name: 'Sammenligning med PrestaShop' }),
  ).toBeVisible();
  await expect(
    page.getByText(
      captureReportScreenshots
        ? 'Kræver manuel vurdering'
        : 'Sikkert match via EAN',
    ),
  ).toBeVisible();
  await expect(page.getByText('Intet match')).toBeVisible();
  await expect(page.getByText('Ingen automatisk destination')).toBeVisible();
  await expect(
    page.getByText(
      'ProductSync fandt ikke et eksisterende produkt. Opret det som nyt, eller spring det over, så det ikke kommer med i planen.',
    ),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Alle 2' })).toBeVisible();
  if (captureReportScreenshots) {
    await page.locator('section.matching-preview-card').screenshot({
      path: 'docs/report/figures/figur-8-1-tvetydigt-match.png',
    });
    await page
      .getByLabel('Handling for Protective gear, blue')
      .selectOption('destination:20:31');
  }
  await page
    .getByLabel('Handling for Protective gear, red')
    .selectOption('destination:20:31');
  await expect(
    page.getByText(
      captureReportScreenshots
        ? '0 gemte og 2 ikke-gemte matchvalg i denne forhåndsvisning.'
        : '0 gemte og 1 ikke-gemt matchvalg i denne forhåndsvisning.',
    ),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Gem matchvalg' }).click();
  await expect(
    page.getByText(
      captureReportScreenshots
        ? '2 gemte og 0 ikke-gemte matchvalg i denne forhåndsvisning.'
        : '1 gemt og 0 ikke-gemte matchvalg i denne forhåndsvisning.',
    ),
  ).toBeVisible();
  expect(savedMatchDecisionRequest).toMatchObject({
    command: {
      action: 'select-existing',
      destination: { productId: 20, variantId: 31 },
      note: null,
    },
    automaticMatch: {
      candidateKey: 'group:FAMILY-10',
      sourceVariantIndex: 1,
      normalizedIdentifiers: { sku: 'ITEM-10-RED' },
    },
  });
  await page.getByRole('button', { name: 'Vis datakonflikter' }).click();
  await expect(
    page.getByRole('heading', { name: 'Kontrollér forskelle før godkendelse' }),
  ).toBeVisible();
  const conflictRegion = page.getByRole('region', {
    name: 'Kontrollér forskelle før godkendelse',
  });
  await expect(
    conflictRegion.getByText('4 sammenligninger', { exact: true }),
  ).toBeVisible();
  await expect(conflictRegion.getByText('2 kræver vurdering')).toBeVisible();
  await expect(
    conflictRegion.getByText('4 af 4 sammenligninger vises'),
  ).toBeVisible();
  await conflictRegion
    .getByRole('button', { name: 'Kræver vurdering 2' })
    .click();
  await expect(
    conflictRegion.getByText('2 af 4 sammenligninger vises'),
  ).toBeVisible();
  await expect(conflictRegion.getByText('EAN', { exact: true })).toHaveCount(0);
  await conflictRegion.getByRole('button', { name: 'Alle 4' }).click();
  await conflictRegion.getByLabel('Søg i konflikter').fill('Indkøbspris');
  await expect(
    conflictRegion.getByText('1 af 4 sammenligninger vises'),
  ).toBeVisible();
  await expect(conflictRegion.getByText('Indkøbspris')).toBeVisible();
  await conflictRegion.getByLabel('Søg i konflikter').clear();
  await expect(
    conflictRegion.getByText('Kræver særskilt godkendelse'),
  ).toBeVisible();
  await expect(conflictRegion.getByText('Begrænset lager')).toBeVisible();
  await expect(
    conflictRegion.getByText('0 midlertidige leverandørvalg'),
  ).toBeVisible();
  await expect(
    conflictRegion.getByLabel('Protective gear, red – Indkøbspris'),
  ).toHaveValue('keep-existing');
  await conflictRegion
    .getByLabel('Protective gear, red – Indkøbspris')
    .selectOption('use-supplier');
  await expect(
    conflictRegion.getByText('1 midlertidigt leverandørvalg'),
  ).toBeVisible();
  await expect(
    conflictRegion.getByText('0 gemte og 4 ikke-gemte feltvalg.'),
  ).toBeVisible();
  await conflictRegion
    .getByRole('button', { name: 'Gem konfliktvalg' })
    .click();
  await expect(
    conflictRegion.getByText('4 gemte og 0 ikke-gemte feltvalg.'),
  ).toBeVisible();
  expect(savedConflictDecisionRequests).toHaveLength(4);
  expect(savedConflictDecisionRequests).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        importRunId: expect.any(String),
        decision: expect.objectContaining({
          candidateKey: 'group:FAMILY-10',
          sourceVariantIndex: 1,
          field: 'purchasePrice',
          action: 'use-supplier',
        }),
      }),
      expect.objectContaining({
        decision: expect.objectContaining({
          field: 'supplierStock',
          action: 'keep-existing',
        }),
      }),
    ]),
  );
  await conflictRegion
    .getByRole('button', { name: 'Vis ændringsplan' })
    .click();
  const changePlanRegion = page.getByRole('region', {
    name: 'Dette vil en senere godkendelse ændre',
  });
  await expect(changePlanRegion.getByText('1 feltændringer')).toBeVisible();
  await expect(
    changePlanRegion.getByRole('button', { name: 'Godkend planen' }),
  ).toBeDisabled();
  if (captureReportScreenshots) {
    await changePlanRegion.screenshot({
      path: 'docs/report/figures/figur-8-2-skrivefri-aendringsplan.png',
    });
  }
  await changePlanRegion
    .getByLabel('Jeg har gennemgået planen og godkender de viste ændringer.')
    .check();
  await changePlanRegion
    .getByLabel('Bemærkning (valgfri)')
    .fill('Kontrolleret i browsertesten.');
  await changePlanRegion
    .getByRole('button', { name: 'Godkend planen' })
    .click();
  const approvedPlanRegion = page.getByRole('region', {
    name: 'Ændringsplanen er godkendt',
  });
  await expect(
    approvedPlanRegion.getByText('Godkendt', { exact: true }),
  ).toBeVisible();
  await expect(
    approvedPlanRegion.getByText('Klar til næste trin'),
  ).toBeVisible();
  await expect(
    approvedPlanRegion.getByText('PrestaShop er endnu ikke ændret.'),
  ).toBeVisible();
  await expect(
    approvedPlanRegion.getByRole('button', { name: 'Gå til synkronisering' }),
  ).toBeVisible();
  expect(savedPlanApprovalRequest).toMatchObject({
    importRunId: expect.any(String),
    expectedApprovalBasisFingerprint: 'a'.repeat(64),
    approval: {
      confirmed: true,
      note: 'Kontrolleret i browsertesten.',
    },
  });
  await page.getByRole('button', { name: 'Fase 3 Sammenlign' }).click();
  await expect(
    conflictRegion.getByText(
      'Gemte konfliktvalg er auditspor, men der er endnu ikke godkendt ændringer. Denne visning skriver ikke til PrestaShop.',
    ),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Fase 2 Forstå data' }).click();
  await expect(
    page.getByText(
      'Produktgrupperne er ikke gemt, matchet eller sendt til PrestaShop.',
    ),
  ).toBeVisible();
  await expect(
    page.getByText('Tekniske detaljer – kun ved fejl'),
  ).toBeVisible();
  await page.getByLabel('Navn på leverandørprofil').fill('Testleverandør');
  await page.getByRole('button', { name: 'Gem som leverandørprofil' }).click();
  await expect(page.getByText('Testleverandør er gemt')).toBeVisible();
  await expect(page.getByText('Version 1 · Klar til genbrug')).toBeVisible();
  expect(savedProfileRequest).toMatchObject({
    name: 'Testleverandør',
    source: { format: 'csv', delimiter: 'semicolon' },
  });
  await expect(
    page.getByText(
      'Produktdata, produktmatch og konfliktvalg gemmes ikke i profilen. Handlingen starter ingen import og ændrer ikke PrestaShop.',
    ),
  ).toBeVisible();
});

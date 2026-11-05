import { describe, expect, it, vi } from 'vitest';
import {
  ImportPreviewError,
  requestImportPreview,
  requestConflictPreview,
  requestMappingPreview,
} from './import-client.js';

describe('requestImportPreview', () => {
  it('requests and validates a read-only preview', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          preview: {
            sourceName: 'supplier.csv',
            format: 'csv',
            discoveredFields: ['sku'],
            distinctValues: { sku: ['A-1'] },
            recordCount: 1,
            records: [],
            truncated: false,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    const preview = await requestImportPreview(
      {
        sourceName: 'supplier.csv',
        format: 'csv',
        delimiter: 'semicolon',
        content: 'sku\nA-1',
      },
      fetchMock,
    );
    expect(preview.recordCount).toBe(1);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/import/preview',
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    );
  });

  it('keeps the server parsing message for the user', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ message: 'CSV-filen mangler overskrifter.' }),
        {
          status: 422,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );
    await expect(
      requestImportPreview(
        { sourceName: 'bad.csv', format: 'csv', content: 'x' },
        fetchMock,
      ),
    ).rejects.toEqual(
      expect.objectContaining<Partial<ImportPreviewError>>({
        code: 'INVALID_FILE',
        detail: 'CSV-filen mangler overskrifter.',
      }),
    );
  });
});

describe('requestConflictPreview', () => {
  it('requests an authoritative write-free conflict preview', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          conflictPreview: {
            items: [],
            comparisonCount: 4,
            reviewCount: 2,
            blockedCount: 0,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    const result = await requestConflictPreview(
      {
        importRunId: 'run-1',
        sourceName: 'supplier.csv',
        format: 'csv',
        delimiter: 'semicolon',
        content: 'sku\nA-1',
        mappings: [{ sourceField: 'sku', target: 'variant.supplierSku' }],
      },
      fetchMock,
    );
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/import/conflict-preview',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        body: expect.stringContaining('run-1'),
      }),
    );
    expect(result).toMatchObject({ comparisonCount: 4, blockedCount: 0 });
  });
});

describe('requestMappingPreview', () => {
  it('sends the selected field connections', async () => {
    const profileDocument = {
      source: { format: 'csv' as const, delimiter: 'semicolon' as const },
      groupingSourceField: null,
      mappings: [
        {
          sourceField: 'sku',
          target: { kind: 'field', field: 'variant.supplierSku' },
          transformations: [{ kind: 'trim' }],
        },
      ],
    };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          mappingPreview: {
            success: true,
            records: [],
            profileDocument,
            normalizedPreview: {
              candidateCount: 1,
              issueCount: 0,
              truncated: false,
              candidates: [],
            },
            matchingPreview: {
              status: 'ready',
              productsScanned: 21,
              variants: [],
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
              destinationsTruncated: false,
            },
          },
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );
    const result = await requestMappingPreview(
      {
        sourceName: 'supplier.csv',
        format: 'csv',
        delimiter: 'semicolon',
        content: 'sku\nA-1',
        mappings: [
          { sourceField: 'sku', target: 'variant.supplierSku' },
          {
            sourceField: 'stock',
            target: 'variant.supplierStockStatus',
            stockStatusRules: [
              { sourceValue: 'limited', targetStatus: 'limited' },
            ],
          },
        ],
      },
      fetchMock,
    );
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/import/mapping-preview',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('variant.supplierSku'),
      }),
    );
    expect(fetchMock.mock.calls[0]?.[1]?.body).toContain('stockStatusRules');
    expect(result.profileDocument).toEqual(profileDocument);
    expect(result.normalizedPreview?.candidateCount).toBe(1);
    expect(result.matchingPreview).toMatchObject({
      status: 'ready',
      productsScanned: 21,
      destinationsTruncated: false,
    });
  });
});

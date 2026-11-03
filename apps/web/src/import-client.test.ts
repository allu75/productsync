import { describe, expect, it, vi } from 'vitest';
import { ImportPreviewError, requestImportPreview } from './import-client.js';

describe('requestImportPreview', () => {
  it('requests and validates a read-only preview', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          preview: {
            sourceName: 'supplier.csv',
            format: 'csv',
            discoveredFields: ['sku'],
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
    expect(fetchMock).toHaveBeenCalledWith('/api/import/preview',
      expect.objectContaining({ method: 'POST', credentials: 'include' }));
  });

  it('keeps the server parsing message for the user', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: 'CSV-filen mangler overskrifter.' }), {
        status: 422,
        headers: { 'Content-Type': 'application/json' },
      }),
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

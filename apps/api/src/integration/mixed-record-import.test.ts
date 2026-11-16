import { readFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';

const servers: Server[] = [];

afterEach(async () => {
  await Promise.all(
    servers
      .splice(0)
      .map(
        (server) =>
          new Promise<void>((resolve, reject) =>
            server.close((error) => (error ? reject(error) : resolve()))),
      ),
  );
});

describe('mixed valid and invalid supplier records', () => {
  it('reports the invalid record while only the valid candidate continues to matching', async () => {
    const loadMatchTargets = vi.fn().mockResolvedValue({
      productsScanned: 0,
      destinations: [],
    });
    const app = createApp({
      importPreview: { loadMatchTargets },
      authenticationApi: {
        login: vi.fn(),
        logout: vi.fn(),
        secureCookies: false,
        authenticate: vi.fn().mockResolvedValue({
          userId: 'operator-1',
          email: 'operator@example.com',
          role: 'operator',
        }),
      },
    });
    const server = app.listen(0, '127.0.0.1');
    servers.push(server);
    await new Promise<void>((resolve) => server.once('listening', resolve));
    const { port } = server.address() as AddressInfo;
    const content = readFileSync(
      new URL('./fixtures/mixed-records.csv', import.meta.url),
      'utf8',
    );

    const response = await fetch(
      `http://127.0.0.1:${port}/api/import/mapping-preview`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `productsync_session=${'a'.repeat(43)}`,
        },
        body: JSON.stringify({
          sourceName: 'mixed-records.csv',
          format: 'csv',
          delimiter: 'semicolon',
          content,
          mappings: [
            {
              sourceField: 'group_code',
              target: 'group.externalGroupReference',
            },
            { sourceField: 'sku', target: 'variant.supplierSku' },
            { sourceField: 'cost', target: 'variant.purchasePriceDkk' },
          ],
        }),
      },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      mappingPreview: {
        success: true,
        recordCount: 2,
        readyRecordCount: 1,
        invalidRecordCount: 1,
        fieldErrorCount: 1,
        records: [
          {
            sourceRecordIndex: 0,
            status: 'has-errors',
            fields: [
              {},
              {},
              {
                sourceField: 'cost',
                result: {
                  success: false,
                  error: { code: 'DECIMAL_INVALID' },
                },
              },
            ],
          },
          { sourceRecordIndex: 1, status: 'ready' },
        ],
        normalizedPreview: {
          candidateCount: 2,
          actionableCandidateCount: 1,
          issueCount: 1,
        },
        matchingPreview: {
          status: 'ready',
          variants: [
            {
              candidateKey: 'group:FAMILY-VALID',
              sourceRecordIndex: 1,
              status: 'unmatched',
            },
          ],
        },
      },
    });
    expect(loadMatchTargets).toHaveBeenCalledOnce();
  });
});

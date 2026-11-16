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
            server.close((error) => (error ? reject(error) : resolve())),
          ),
      ),
  );
});

async function startApi() {
  const loadMatchTargets = vi.fn();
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
  return { baseUrl: `http://127.0.0.1:${port}`, loadMatchTargets };
}

function fixture(name: string) {
  return readFileSync(new URL(`./fixtures/invalid/${name}`, import.meta.url), {
    encoding: 'utf8',
  });
}

describe('invalid supplier file fixtures', () => {
  it.each([
    {
      name: 'malformed.csv',
      request: {
        sourceName: 'malformed.csv',
        format: 'csv',
        delimiter: 'semicolon',
        content: fixture('malformed.csv'),
      },
      expectedCode: 'CSV_INVALID_FORMAT',
    },
    {
      name: 'malformed.xml',
      request: {
        sourceName: 'malformed.xml',
        format: 'xml',
        recordPath: 'catalog.product',
        content: fixture('malformed.xml'),
      },
      expectedCode: 'XML_INVALID_FORMAT',
    },
  ])(
    'rejects $name with an understandable error and no external access',
    async ({ request, expectedCode }) => {
      const { baseUrl, loadMatchTargets } = await startApi();
      const response = await fetch(`${baseUrl}/api/import/preview`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `productsync_session=${'a'.repeat(43)}`,
        },
        body: JSON.stringify(request),
      });

      expect(response.status).toBe(422);
      await expect(response.json()).resolves.toMatchObject({
        code: expectedCode,
        message: expect.any(String),
      });
      expect(loadMatchTargets).not.toHaveBeenCalled();
    },
  );
});

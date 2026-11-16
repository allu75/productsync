import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { PrestaShopRequestError, requestPrestaShop } from './request.js';

const connection = {
  baseUrl: 'http://localhost:8080',
  apiKey: 'A'.repeat(32),
};
const url = new URL('/api/products/', connection.baseUrl);
const errorCases = JSON.parse(
  readFileSync(
    new URL(
      '../../integration/fixtures/prestashop-error-cases.json',
      import.meta.url,
    ),
    'utf8',
  ),
) as Array<{
  status: number;
  kind: string;
  retryable: boolean;
  message: string;
}>;

describe('requestPrestaShop', () => {
  it.each(errorCases)(
    'classifies HTTP $status as $kind without exposing the raw response',
    async ({ status, kind, retryable, message }) => {
      const fetchImplementation = vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          new Response('credential=RAW_RESPONSE_MUST_NOT_LEAK', { status }),
        );

      const error = await requestPrestaShop(
        connection,
        url,
        {},
        fetchImplementation,
      ).catch((caught: unknown) => caught);

      expect(error).toMatchObject({ status, kind, retryable, message });
      expect(String(error)).not.toContain('RAW_RESPONSE_MUST_NOT_LEAK');
    },
  );

  it('classifies an aborted request as a retryable timeout', async () => {
    const fetchImplementation = vi.fn<typeof fetch>((_input, init) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'));
        });
      });
    });

    await expect(
      requestPrestaShop(connection, url, {}, fetchImplementation, 1),
    ).rejects.toMatchObject({ kind: 'timeout', retryable: true });
  });

  it('does not include the API key in network errors', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new Error('Connection refused'));

    const error = await requestPrestaShop(
      connection,
      url,
      {},
      fetchImplementation,
    ).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(PrestaShopRequestError);
    expect(error).toMatchObject({ kind: 'network', retryable: true });
    expect(String(error)).not.toContain(connection.apiKey);
  });
});

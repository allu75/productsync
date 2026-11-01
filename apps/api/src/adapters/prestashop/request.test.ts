import { describe, expect, it, vi } from 'vitest';
import { PrestaShopRequestError, requestPrestaShop } from './request.js';

const connection = {
  baseUrl: 'http://localhost:8080',
  apiKey: 'A'.repeat(32),
};
const url = new URL('/api/products/', connection.baseUrl);

describe('requestPrestaShop', () => {
  it.each([
    [401, 'authentication', false],
    [404, 'not_found', false],
    [429, 'rate_limited', true],
    [503, 'server', true],
  ] as const)('classifies HTTP %i as %s', async (status, kind, retryable) => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('', { status }));

    await expect(
      requestPrestaShop(connection, url, {}, fetchImplementation),
    ).rejects.toMatchObject({ status, kind, retryable });
  });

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

import { describe, expect, it, vi } from 'vitest';
import { fetchProductImage } from './images.js';

const connection = {
  baseUrl: 'http://localhost:8080',
  apiKey: 'A'.repeat(32),
  languageId: 1,
};

describe('fetchProductImage', () => {
  it('returns a supported non-empty image', async () => {
    const fetchImplementation = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(new Uint8Array([1, 2, 3]), {
        headers: { 'content-type': 'image/jpeg' },
      }),
    );

    const image = await fetchProductImage(
      connection,
      1,
      2,
      fetchImplementation,
    );

    expect(image.contentType).toBe('image/jpeg');
    expect(image.bytes).toEqual(new Uint8Array([1, 2, 3]));
    expect(fetchImplementation.mock.calls[0]?.[0].toString()).toBe(
      'http://localhost:8080/api/images/products/1/2',
    );
  });

  it('rejects an unsupported MIME type', async () => {
    const fetchImplementation = vi.fn<typeof fetch>().mockResolvedValue(
      new Response('not an image', {
        headers: { 'content-type': 'text/plain' },
      }),
    );

    await expect(
      fetchProductImage(connection, 1, 2, fetchImplementation),
    ).rejects.toThrow('ikke-understøttet MIME-type');
  });

  it('reports authorization failures without exposing the key', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('', { status: 401 }));

    await expect(
      fetchProductImage(connection, 1, 2, fetchImplementation),
    ).rejects.toMatchObject({
      kind: 'authentication',
      status: 401,
      retryable: false,
    });
  });
});

import type { PrestaShopConnection } from './client.js';

const allowedImageTypes = new Set(['image/gif', 'image/jpeg', 'image/png']);
const maximumImageBytes = 10 * 1024 * 1024;

export interface PrestaShopImage {
  contentType: string;
  bytes: Uint8Array;
}

function positiveInteger(value: number, label: string): void {
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${label} skal være et positivt heltal.`);
  }
}

export async function fetchProductImage(
  connection: PrestaShopConnection,
  productId: number,
  imageId: number,
  fetchImplementation: typeof fetch = fetch,
): Promise<PrestaShopImage> {
  positiveInteger(productId, 'Produkt-id');
  positiveInteger(imageId, 'Billed-id');

  const url = new URL(
    `/api/images/products/${productId}/${imageId}`,
    connection.baseUrl,
  );
  const authorization = Buffer.from(`${connection.apiKey}:`).toString('base64');
  const response = await fetchImplementation(url, {
    headers: { Authorization: `Basic ${authorization}` },
  });

  if (!response.ok) {
    throw new Error(
      `PrestaShop-billedet svarede med HTTP-status ${response.status}.`,
    );
  }

  const contentType = response.headers.get('content-type')?.split(';')[0];

  if (!contentType || !allowedImageTypes.has(contentType)) {
    throw new Error(
      'PrestaShop-billedet havde en ikke-understøttet MIME-type.',
    );
  }

  const declaredLength = Number(response.headers.get('content-length'));

  if (Number.isFinite(declaredLength) && declaredLength > maximumImageBytes) {
    throw new Error(
      'PrestaShop-billedet overskred størrelsesgrænsen på 10 MB.',
    );
  }

  const bytes = new Uint8Array(await response.arrayBuffer());

  if (bytes.byteLength === 0 || bytes.byteLength > maximumImageBytes) {
    throw new Error('PrestaShop-billedet havde en ugyldig størrelse.');
  }

  return { contentType, bytes };
}

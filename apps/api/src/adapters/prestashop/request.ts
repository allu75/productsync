import type { PrestaShopCredentials } from './client.js';

export type PrestaShopErrorKind =
  | 'authentication'
  | 'validation'
  | 'not_found'
  | 'rate_limited'
  | 'server'
  | 'timeout'
  | 'network'
  | 'unexpected_status';

export class PrestaShopRequestError extends Error {
  readonly kind: PrestaShopErrorKind;
  readonly status: number | undefined;
  readonly retryable: boolean;

  constructor(
    message: string,
    kind: PrestaShopErrorKind,
    retryable: boolean,
    status?: number,
  ) {
    super(message);
    this.name = 'PrestaShopRequestError';
    this.kind = kind;
    this.retryable = retryable;
    this.status = status;
  }
}

function errorForStatus(status: number): PrestaShopRequestError {
  if (status === 401 || status === 403) {
    return new PrestaShopRequestError(
      'PrestaShop afviste API-adgangen.',
      'authentication',
      false,
      status,
    );
  }

  if (status === 400 || status === 422) {
    return new PrestaShopRequestError(
      'PrestaShop afviste de sendte data.',
      'validation',
      false,
      status,
    );
  }

  if (status === 404) {
    return new PrestaShopRequestError(
      'PrestaShop-ressourcen blev ikke fundet.',
      'not_found',
      false,
      status,
    );
  }

  if (status === 429) {
    return new PrestaShopRequestError(
      'PrestaShop begrænsede antallet af forespørgsler.',
      'rate_limited',
      true,
      status,
    );
  }

  if (status >= 500) {
    return new PrestaShopRequestError(
      'PrestaShop havde en midlertidig serverfejl.',
      'server',
      true,
      status,
    );
  }

  return new PrestaShopRequestError(
    `PrestaShop svarede med en uventet HTTP-status (${status}).`,
    'unexpected_status',
    false,
    status,
  );
}

export async function requestPrestaShop(
  connection: PrestaShopCredentials,
  url: URL,
  init: RequestInit = {},
  fetchImplementation: typeof fetch = fetch,
  timeoutMs = 10_000,
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const headers = new Headers(init.headers);
  const authorization = Buffer.from(`${connection.apiKey}:`).toString('base64');
  headers.set('Authorization', `Basic ${authorization}`);

  try {
    const response = await fetchImplementation(url, {
      ...init,
      headers,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw errorForStatus(response.status);
    }

    return response;
  } catch (error) {
    if (error instanceof PrestaShopRequestError) {
      throw error;
    }

    if (error instanceof Error && error.name === 'AbortError') {
      throw new PrestaShopRequestError(
        'Forbindelsen til PrestaShop fik timeout.',
        'timeout',
        true,
      );
    }

    throw new PrestaShopRequestError(
      'PrestaShop kunne ikke nås på netværket.',
      'network',
      true,
    );
  } finally {
    clearTimeout(timeout);
  }
}

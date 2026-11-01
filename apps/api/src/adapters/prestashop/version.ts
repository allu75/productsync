import { z } from 'zod';
import type { PrestaShopCredentials } from './client.js';
import { requestPrestaShop } from './request.js';

export const VERIFIED_PRESTASHOP_WRITE_VERSION = '9.2.1';

const prestaShopVersionSchema = z
  .string()
  .trim()
  .regex(/^\d+\.\d+\.\d+(?:\.\d+)?$/);

export interface PrestaShopVersionCompatibility {
  observedVersion: string;
  readStatus: 'verified' | 'unverified';
  writeStatus: 'verified' | 'blocked';
}

export async function detectPrestaShopVersion(
  credentials: PrestaShopCredentials,
  fetchImplementation: typeof fetch = fetch,
): Promise<string> {
  const response = await requestPrestaShop(
    credentials,
    new URL('/api/', credentials.baseUrl),
    { headers: { Accept: 'application/xml' } },
    fetchImplementation,
  );
  const parsedVersion = prestaShopVersionSchema.safeParse(
    response.headers.get('PSWS-Version'),
  );

  if (!parsedVersion.success) {
    throw new Error('PrestaShop returnerede ikke en gyldig versionsoplysning.');
  }

  return parsedVersion.data;
}

export function assessPrestaShopVersion(
  observedVersion: string,
): PrestaShopVersionCompatibility {
  const parsedVersion = prestaShopVersionSchema.safeParse(observedVersion);

  if (!parsedVersion.success) {
    throw new Error('PrestaShop-versionen havde et ugyldigt format.');
  }

  const verified = parsedVersion.data === VERIFIED_PRESTASHOP_WRITE_VERSION;
  return {
    observedVersion: parsedVersion.data,
    readStatus: verified ? 'verified' : 'unverified',
    writeStatus: verified ? 'verified' : 'blocked',
  };
}

export async function requireVerifiedPrestaShopWriteVersion(
  credentials: PrestaShopCredentials,
  fetchImplementation: typeof fetch = fetch,
): Promise<PrestaShopVersionCompatibility> {
  const compatibility = assessPrestaShopVersion(
    await detectPrestaShopVersion(credentials, fetchImplementation),
  );

  if (compatibility.writeStatus !== 'verified') {
    throw new Error(
      `Skrivning er blokeret for den ikke-verificerede PrestaShop-version ${compatibility.observedVersion}.`,
    );
  }

  return compatibility;
}

import { describe, expect, it, vi } from 'vitest';
import {
  assessPrestaShopVersion,
  detectPrestaShopVersion,
  requireVerifiedPrestaShopWriteVersion,
} from './version.js';

const credentials = {
  baseUrl: 'http://localhost:8080',
  apiKey: 'A'.repeat(32),
};

function versionResponse(version?: string): Response {
  if (!version) {
    return new Response('<prestashop />');
  }

  return new Response('<prestashop />', {
    headers: { 'PSWS-Version': version },
  });
}

describe('PrestaShop version compatibility', () => {
  it('reads the authenticated PSWS-Version header', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(versionResponse('9.2.1'));

    await expect(
      detectPrestaShopVersion(credentials, fetchImplementation),
    ).resolves.toBe('9.2.1');
  });

  it('rejects a missing or malformed version header', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(versionResponse());

    await expect(
      detectPrestaShopVersion(credentials, fetchImplementation),
    ).rejects.toThrow('gyldig versionsoplysning');
    expect(() => assessPrestaShopVersion('unknown')).toThrow('ugyldigt format');
  });

  it('marks only the tested 9.2.1 version as write-compatible', () => {
    expect(assessPrestaShopVersion('9.2.1')).toEqual({
      observedVersion: '9.2.1',
      readStatus: 'verified',
      writeStatus: 'verified',
    });
    expect(assessPrestaShopVersion('1.7.8.11')).toEqual({
      observedVersion: '1.7.8.11',
      readStatus: 'unverified',
      writeStatus: 'blocked',
    });
  });

  it('blocks writes to an unverified version', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(versionResponse('9.2.2'));

    await expect(
      requireVerifiedPrestaShopWriteVersion(credentials, fetchImplementation),
    ).rejects.toThrow('Skrivning er blokeret');
  });
});

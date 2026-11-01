import { describe, expect, it, vi } from 'vitest';
import {
  findActiveTargetLanguage,
  listPrestaShopLanguages,
} from './languages.js';

const credentials = {
  baseUrl: 'http://localhost:8080',
  apiKey: 'A'.repeat(32),
};

describe('PrestaShop languages', () => {
  it('normalizes the language list', async () => {
    const fetchImplementation = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        languages: [
          { id: 1, name: 'English (English)', iso_code: 'en', active: 1 },
          { id: 2, name: 'Dansk (Danish)', iso_code: 'da', active: '0' },
        ],
      }),
    );

    await expect(
      listPrestaShopLanguages(credentials, fetchImplementation),
    ).resolves.toEqual([
      { id: 1, name: 'English (English)', isoCode: 'en', active: true },
      { id: 2, name: 'Dansk (Danish)', isoCode: 'da', active: false },
    ]);
  });

  it('finds only an active target language', () => {
    const languages = [
      { id: 1, name: 'English', isoCode: 'en', active: true },
      { id: 2, name: 'Dansk', isoCode: 'da', active: false },
    ];

    expect(findActiveTargetLanguage(languages, 1).isoCode).toBe('en');
    expect(() => findActiveTargetLanguage(languages, 2)).toThrow('inaktivt');
  });
});

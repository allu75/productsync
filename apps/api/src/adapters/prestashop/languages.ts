import { z } from 'zod';
import type { PrestaShopCredentials } from './client.js';
import { requestPrestaShop } from './request.js';

const activeSchema = z.union([z.literal(0), z.literal(1), z.enum(['0', '1'])]);

const languageResponseSchema = z.object({
  languages: z.array(
    z.object({
      id: z.number().int().positive(),
      name: z.string().min(1),
      iso_code: z.string().min(2).max(5),
      active: activeSchema,
    }),
  ),
});

export interface PrestaShopLanguage {
  id: number;
  name: string;
  isoCode: string;
  active: boolean;
}

export async function listPrestaShopLanguages(
  credentials: PrestaShopCredentials,
  fetchImplementation: typeof fetch = fetch,
): Promise<PrestaShopLanguage[]> {
  const url = new URL('/api/languages/', credentials.baseUrl);
  url.searchParams.set('display', '[id,name,iso_code,active]');
  url.searchParams.set('output_format', 'JSON');
  const response = await requestPrestaShop(
    credentials,
    url,
    { headers: { Accept: 'application/json' } },
    fetchImplementation,
  );
  const result = languageResponseSchema.safeParse(await response.json());

  if (!result.success) {
    throw new Error('PrestaShop returnerede et ukendt sprogformat.');
  }

  return result.data.languages.map((language) => ({
    id: language.id,
    name: language.name,
    isoCode: language.iso_code,
    active: language.active === 1 || language.active === '1',
  }));
}

export function findActiveTargetLanguage(
  languages: PrestaShopLanguage[],
  languageId: number,
): PrestaShopLanguage {
  const language = languages.find(
    (candidate) => candidate.id === languageId && candidate.active,
  );

  if (!language) {
    throw new Error(
      'Det valgte PrestaShop-målsprog findes ikke eller er inaktivt.',
    );
  }

  return language;
}

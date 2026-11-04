import type { SupplierMappingProfileDocument } from './import-client.js';

export type StoredSupplierMappingProfile = {
  profile: SupplierMappingProfileDocument & {
    profileId: string;
    name: string;
  };
  version: number;
  createdByUserId: string;
  updatedByUserId: string;
  createdAt: string;
  updatedAt: string;
};

export class SupplierMappingProfileRequestError extends Error {
  constructor(
    readonly code:
      | 'PROFILE_ALREADY_EXISTS'
      | 'INVALID_INPUT'
      | 'INVALID_RESPONSE'
      | 'REQUEST_FAILED',
  ) {
    super(code);
    this.name = 'SupplierMappingProfileRequestError';
  }
}

function isStoredProfile(value: unknown): value is StoredSupplierMappingProfile {
  if (!value || typeof value !== 'object') return false;
  const stored = value as Record<string, unknown>;
  if (!stored.profile || typeof stored.profile !== 'object') return false;
  const profile = stored.profile as Record<string, unknown>;
  return (
    typeof profile.profileId === 'string' &&
    typeof profile.name === 'string' &&
    typeof stored.version === 'number' &&
    typeof stored.createdByUserId === 'string' &&
    typeof stored.updatedByUserId === 'string' &&
    typeof stored.createdAt === 'string' &&
    typeof stored.updatedAt === 'string'
  );
}

export async function createSupplierMappingProfile(
  input: SupplierMappingProfileDocument & { name: string },
  fetchImplementation: typeof fetch = fetch,
): Promise<StoredSupplierMappingProfile> {
  const response = await fetchImplementation('/api/supplier-mapping-profiles', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (response.status === 409) {
    throw new SupplierMappingProfileRequestError('PROFILE_ALREADY_EXISTS');
  }
  if (response.status === 422) {
    throw new SupplierMappingProfileRequestError('INVALID_INPUT');
  }
  if (!response.ok) {
    throw new SupplierMappingProfileRequestError('REQUEST_FAILED');
  }
  const body = (await response.json()) as { profile?: unknown };
  if (!isStoredProfile(body.profile)) {
    throw new SupplierMappingProfileRequestError('INVALID_RESPONSE');
  }
  return body.profile;
}

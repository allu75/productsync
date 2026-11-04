import { describe, expect, it, vi } from 'vitest';
import {
  createSupplierMappingProfile,
  listSupplierMappingProfiles,
  SupplierMappingProfileRequestError,
} from './supplier-mapping-profile-client.js';

const input = {
  name: 'Alternate supplier',
  source: { format: 'csv' as const, delimiter: 'semicolon' as const },
  groupingSourceField: 'parent_code',
  mappings: [
    {
      sourceField: 'parent_code',
      target: { kind: 'field', field: 'group.externalGroupReference' },
      transformations: [{ kind: 'trim' }],
    },
  ],
};

describe('createSupplierMappingProfile', () => {
  it('creates a profile with the personal session', async () => {
    const stored = {
      profile: { profileId: 'profile-1', ...input },
      version: 1,
      createdByUserId: 'operator-1',
      updatedByUserId: 'operator-1',
      createdAt: '2026-11-04T12:00:00.000Z',
      updatedAt: '2026-11-04T12:00:00.000Z',
    };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ profile: stored }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(createSupplierMappingProfile(input, fetchMock)).resolves.toEqual(
      stored,
    );
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/supplier-mapping-profiles',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        body: JSON.stringify(input),
      }),
    );
  });

  it('reports a duplicate profile name', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('', { status: 409 }));

    await expect(createSupplierMappingProfile(input, fetchMock)).rejects.toEqual(
      expect.objectContaining<Partial<SupplierMappingProfileRequestError>>({
        code: 'PROFILE_ALREADY_EXISTS',
      }),
    );
  });

  it('rejects an unknown response format', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ profile: { version: 1 } }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(createSupplierMappingProfile(input, fetchMock)).rejects.toEqual(
      expect.objectContaining<Partial<SupplierMappingProfileRequestError>>({
        code: 'INVALID_RESPONSE',
      }),
    );
  });
});

describe('listSupplierMappingProfiles', () => {
  it('lists profiles using the personal session', async () => {
    const stored = {
      profile: { profileId: 'profile-1', ...input },
      version: 1,
      createdByUserId: 'operator-1',
      updatedByUserId: 'operator-1',
      createdAt: '2026-11-04T12:00:00.000Z',
      updatedAt: '2026-11-04T12:00:00.000Z',
    };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ profiles: [stored] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(listSupplierMappingProfiles(fetchMock)).resolves.toEqual([stored]);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/supplier-mapping-profiles',
      { credentials: 'include' },
    );
  });

  it('rejects an invalid profile list', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ profiles: [{ version: 1 }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(listSupplierMappingProfiles(fetchMock)).rejects.toEqual(
      expect.objectContaining<Partial<SupplierMappingProfileRequestError>>({
        code: 'INVALID_RESPONSE',
      }),
    );
  });
});

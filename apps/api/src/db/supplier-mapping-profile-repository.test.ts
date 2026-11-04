import type { Selectable } from 'kysely';
import { describe, expect, it } from 'vitest';
import type {
  SupplierMappingProfileEvents,
  SupplierMappingProfiles,
} from './generated.js';
import {
  decodeSupplierMappingProfileEventRow,
  decodeSupplierMappingProfileRow,
  encodeSupplierMappingProfileRow,
  StoredSupplierMappingProfileInvalidError,
} from './supplier-mapping-profile-repository.js';

const profile = {
  profileId: 'alternate-supplier',
  name: 'Alternate supplier',
  source: { format: 'csv' as const, delimiter: 'semicolon' as const },
  groupingSourceField: 'parent_code',
  mappings: [
    {
      sourceField: 'parent_code',
      target: {
        kind: 'field' as const,
        field: 'group.externalGroupReference' as const,
      },
      transformations: [{ kind: 'trim' as const }],
    },
  ],
};

const metadata = {
  version: 1,
  createdByUserId: 'admin-1',
  updatedByUserId: 'admin-1',
  createdAt: new Date('2026-11-04T10:00:00.000Z'),
  updatedAt: new Date('2026-11-04T10:00:00.000Z'),
};

describe('supplier mapping profile persistence codec', () => {
  it('round-trips a valid profile and metadata', () => {
    const row = encodeSupplierMappingProfileRow(profile, metadata);

    expect(
      decodeSupplierMappingProfileRow(row as Selectable<SupplierMappingProfiles>),
    ).toEqual({ profile, ...metadata });
  });

  it('accepts JSON parsed by the MySQL driver', () => {
    const row = encodeSupplierMappingProfileRow(profile, metadata);
    const parsedRow = {
      ...row,
      document_json: JSON.parse(row.document_json),
    } as Selectable<SupplierMappingProfiles>;

    expect(decodeSupplierMappingProfileRow(parsedRow).profile).toEqual(profile);
  });

  it('rejects mismatched source formats', () => {
    const row = encodeSupplierMappingProfileRow(profile, metadata);

    expect(() =>
      decodeSupplierMappingProfileRow({
        ...row,
        source_format: 'xml',
      } as Selectable<SupplierMappingProfiles>),
    ).toThrow(StoredSupplierMappingProfileInvalidError);
  });

  it('decodes an auditable profile snapshot', () => {
    const event = decodeSupplierMappingProfileEventRow({
      id: 'event-1',
      profile_id: profile.profileId,
      actor_user_id: 'admin-1',
      event_type: 'created',
      profile_version: 1,
      document_json: JSON.stringify(profile),
      occurred_at: metadata.createdAt,
    } as Selectable<SupplierMappingProfileEvents>);

    expect(event).toMatchObject({
      eventId: 'event-1',
      actorUserId: 'admin-1',
      eventType: 'created',
      profileVersion: 1,
      profile,
    });
  });

  it('rejects an audit snapshot for another profile', () => {
    expect(() =>
      decodeSupplierMappingProfileEventRow({
        id: 'event-1',
        profile_id: 'other-profile',
        actor_user_id: 'admin-1',
        event_type: 'created',
        profile_version: 1,
        document_json: JSON.stringify(profile),
        occurred_at: metadata.createdAt,
      } as Selectable<SupplierMappingProfileEvents>),
    ).toThrow(StoredSupplierMappingProfileInvalidError);
  });
});

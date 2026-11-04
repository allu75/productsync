import { randomUUID } from 'node:crypto';
import type { Kysely, Selectable } from 'kysely';
import {
  supplierMappingProfileSchema,
  type SupplierMappingProfile,
} from '../importing/mapping-profile.js';
import type {
  DB,
  JsonValue,
  SupplierMappingProfileEvents,
  SupplierMappingProfiles,
} from './generated.js';

type ProfileRow = Selectable<SupplierMappingProfiles>;
type ProfileEventRow = Selectable<SupplierMappingProfileEvents>;

export type StoredSupplierMappingProfile = {
  profile: SupplierMappingProfile;
  version: number;
  createdByUserId: string;
  updatedByUserId: string;
  createdAt: Date;
  updatedAt: Date;
};

export class SupplierMappingProfileConflictError extends Error {
  readonly code = 'SUPPLIER_MAPPING_PROFILE_CONFLICT';

  constructor(message: string) {
    super(message);
    this.name = 'SupplierMappingProfileConflictError';
  }
}

export class StoredSupplierMappingProfileInvalidError extends Error {
  readonly code = 'STORED_SUPPLIER_MAPPING_PROFILE_INVALID';

  constructor(message: string) {
    super(message);
    this.name = 'StoredSupplierMappingProfileInvalidError';
  }
}

function parseStoredJson(value: JsonValue | string): unknown {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    throw new StoredSupplierMappingProfileInvalidError(
      'Den gemte leverandørprofil indeholdt ugyldig JSON.',
    );
  }
}

export function encodeSupplierMappingProfileRow(
  profileInput: SupplierMappingProfile,
  metadata: {
    version: number;
    createdByUserId: string;
    updatedByUserId: string;
    createdAt: Date;
    updatedAt: Date;
  },
) {
  const profile = supplierMappingProfileSchema.parse(profileInput);
  if (!Number.isSafeInteger(metadata.version) || metadata.version < 1) {
    throw new SupplierMappingProfileConflictError(
      'Profilversionen skal være et positivt heltal.',
    );
  }
  return {
    id: profile.profileId,
    name: profile.name,
    source_format: profile.source.format,
    version: metadata.version,
    document_json: JSON.stringify(profile),
    created_by_user_id: metadata.createdByUserId,
    updated_by_user_id: metadata.updatedByUserId,
    created_at: metadata.createdAt,
    updated_at: metadata.updatedAt,
  };
}

export function decodeSupplierMappingProfileRow(
  row: ProfileRow,
): StoredSupplierMappingProfile {
  const parsed = supplierMappingProfileSchema.safeParse(
    parseStoredJson(row.document_json),
  );
  if (
    !parsed.success ||
    parsed.data.profileId !== row.id ||
    parsed.data.name !== row.name ||
    parsed.data.source.format !== row.source_format ||
    !Number.isSafeInteger(row.version) ||
    row.version < 1
  ) {
    throw new StoredSupplierMappingProfileInvalidError(
      'Den gemte leverandørprofil stemte ikke overens med databasefelterne.',
    );
  }
  return {
    profile: parsed.data,
    version: row.version,
    createdByUserId: row.created_by_user_id,
    updatedByUserId: row.updated_by_user_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function encodeEventRow(
  stored: StoredSupplierMappingProfile,
  input: {
    eventId: string;
    actorUserId: string;
    eventType: 'created' | 'updated';
    occurredAt: Date;
  },
) {
  return {
    id: input.eventId,
    profile_id: stored.profile.profileId,
    actor_user_id: input.actorUserId,
    event_type: input.eventType,
    profile_version: stored.version,
    document_json: JSON.stringify(stored.profile),
    occurred_at: input.occurredAt,
  };
}

export function decodeSupplierMappingProfileEventRow(row: ProfileEventRow) {
  const profile = supplierMappingProfileSchema.safeParse(
    parseStoredJson(row.document_json),
  );
  if (
    !profile.success ||
    profile.data.profileId !== row.profile_id ||
    !['created', 'updated'].includes(row.event_type) ||
    !Number.isSafeInteger(row.profile_version) ||
    row.profile_version < 1
  ) {
    throw new StoredSupplierMappingProfileInvalidError(
      'Den gemte profilhændelse havde et ugyldigt format.',
    );
  }
  return {
    eventId: row.id,
    profile: profile.data,
    actorUserId: row.actor_user_id,
    eventType: row.event_type as 'created' | 'updated',
    profileVersion: row.profile_version,
    occurredAt: row.occurred_at,
  };
}

export async function findSupplierMappingProfile(
  database: Kysely<DB>,
  profileId: string,
): Promise<StoredSupplierMappingProfile | null> {
  const row = await database
    .selectFrom('supplier_mapping_profiles')
    .selectAll()
    .where('id', '=', profileId)
    .executeTakeFirst();
  return row ? decodeSupplierMappingProfileRow(row) : null;
}

export async function listSupplierMappingProfiles(
  database: Kysely<DB>,
): Promise<StoredSupplierMappingProfile[]> {
  const rows = await database
    .selectFrom('supplier_mapping_profiles')
    .selectAll()
    .orderBy('name', 'asc')
    .execute();
  return rows.map(decodeSupplierMappingProfileRow);
}

export async function createSupplierMappingProfile(
  database: Kysely<DB>,
  profileInput: SupplierMappingProfile,
  actorUserId: string,
  options: { now?: Date; eventId?: string } = {},
): Promise<StoredSupplierMappingProfile> {
  const now = options.now ?? new Date();
  const row = encodeSupplierMappingProfileRow(profileInput, {
    version: 1,
    createdByUserId: actorUserId,
    updatedByUserId: actorUserId,
    createdAt: now,
    updatedAt: now,
  });
  const stored = decodeSupplierMappingProfileRow(row as ProfileRow);

  return database.transaction().execute(async (transaction) => {
    const duplicate = await transaction
      .selectFrom('supplier_mapping_profiles')
      .select('id')
      .where((expression) =>
        expression.or([
          expression('id', '=', stored.profile.profileId),
          expression('name', '=', stored.profile.name),
        ]),
      )
      .executeTakeFirst();
    if (duplicate) {
      throw new SupplierMappingProfileConflictError(
        'En leverandørprofil med samme id eller navn findes allerede.',
      );
    }
    await transaction.insertInto('supplier_mapping_profiles').values(row).execute();
    await transaction
      .insertInto('supplier_mapping_profile_events')
      .values(encodeEventRow(stored, {
        eventId: options.eventId ?? randomUUID(),
        actorUserId,
        eventType: 'created',
        occurredAt: now,
      }))
      .execute();
    return stored;
  });
}

export async function updateSupplierMappingProfile(
  database: Kysely<DB>,
  profileInput: SupplierMappingProfile,
  actorUserId: string,
  expectedVersion: number,
  options: { now?: Date; eventId?: string } = {},
): Promise<StoredSupplierMappingProfile> {
  return database.transaction().execute(async (transaction) => {
    const current = await findSupplierMappingProfile(
      transaction,
      profileInput.profileId,
    );
    if (!current || current.version !== expectedVersion) {
      throw new SupplierMappingProfileConflictError(
        'Leverandørprofilen er ændret eller findes ikke længere.',
      );
    }
    const now = options.now ?? new Date();
    const row = encodeSupplierMappingProfileRow(profileInput, {
      version: current.version + 1,
      createdByUserId: current.createdByUserId,
      updatedByUserId: actorUserId,
      createdAt: current.createdAt,
      updatedAt: now,
    });
    const updateResult = await transaction
      .updateTable('supplier_mapping_profiles')
      .set(row)
      .where('id', '=', profileInput.profileId)
      .where('version', '=', expectedVersion)
      .executeTakeFirst();
    if (updateResult.numUpdatedRows !== 1n) {
      throw new SupplierMappingProfileConflictError(
        'Leverandørprofilen blev ændret under opdateringen.',
      );
    }
    const stored = decodeSupplierMappingProfileRow(row as ProfileRow);
    await transaction
      .insertInto('supplier_mapping_profile_events')
      .values(encodeEventRow(stored, {
        eventId: options.eventId ?? randomUUID(),
        actorUserId,
        eventType: 'updated',
        occurredAt: now,
      }))
      .execute();
    return stored;
  });
}

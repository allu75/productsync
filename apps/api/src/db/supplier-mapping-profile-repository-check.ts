import { loadEnvironment } from '../config/env.js';
import { createDatabase } from './database.js';
import {
  createSupplierMappingProfile,
  findSupplierMappingProfile,
  updateSupplierMappingProfile,
} from './supplier-mapping-profile-repository.js';

function argument(name: string): string | null {
  const index = process.argv.indexOf(name);
  return index >= 0 ? (process.argv[index + 1] ?? null) : null;
}

const email = argument('--email')?.trim().toLocaleLowerCase('en-US');
if (!email) {
  throw new Error('Angiv administratorens e-mail med --email.');
}

const database = createDatabase(loadEnvironment());

try {
  const actor = await database
    .selectFrom('users')
    .select(['id', 'active'])
    .where('email', '=', email)
    .where('role', '=', 'admin')
    .executeTakeFirst();
  if (!actor || actor.active !== 1) {
    throw new Error('Den angivne aktive administratorkonto blev ikke fundet.');
  }

  const suffix = Date.now().toString();
  const profileId = `mapping-profile-check-${suffix}`;
  const created = await createSupplierMappingProfile(
    database,
    {
      profileId,
      name: `Repository-check ${suffix}`,
      source: { format: 'csv', delimiter: 'semicolon' },
      groupingSourceField: 'parent_code',
      mappings: [
        {
          sourceField: 'parent_code',
          target: { kind: 'field', field: 'group.externalGroupReference' },
          transformations: [{ kind: 'trim' }, { kind: 'empty-to-null' }],
        },
        {
          sourceField: 'stock_status',
          target: { kind: 'field', field: 'variant.supplierStock.status' },
          transformations: [
            { kind: 'trim' },
            { kind: 'empty-to-null' },
            {
              kind: 'map-stock-status',
              caseSensitive: false,
              values: [
                { sourceValue: 'available', targetStatus: 'available' },
                { sourceValue: 'limited', targetStatus: 'limited' },
              ],
            },
          ],
        },
      ],
    },
    actor.id,
  );

  const updated = await updateSupplierMappingProfile(
    database,
    {
      ...created.profile,
      name: `${created.profile.name} opdateret`,
    },
    actor.id,
    created.version,
  );
  const reloaded = await findSupplierMappingProfile(database, profileId);
  const events = await database
    .selectFrom('supplier_mapping_profile_events')
    .select(['event_type', 'profile_version'])
    .where('profile_id', '=', profileId)
    .orderBy('profile_version', 'asc')
    .execute();

  if (
    !reloaded ||
    reloaded.version !== 2 ||
    updated.version !== 2 ||
    events.length !== 2 ||
    events[0]?.event_type !== 'created' ||
    events[0]?.profile_version !== 1 ||
    events[1]?.event_type !== 'updated' ||
    events[1]?.profile_version !== 2
  ) {
    throw new Error('Leverandørprofilens persistens eller auditspor var uventet.');
  }

  console.log(
    `Leverandørprofil ${profileId}: version 1 og 2 samt oprettelses- og opdateringsaudit blev verificeret uden import eller PrestaShop-skrivning.`,
  );
} finally {
  await database.destroy();
}

import { createApp } from './app.js';
import {
  loadPrestaShopCreationSpikeEnvironment,
  loadPrestaShopWriteEnvironment,
} from './adapters/prestashop/config.js';
import {
  authenticateToken,
  loginWithPassword,
  logoutSession,
} from './auth/auth-service.js';
import { loadEnvironment } from './config/env.js';
import { createDatabase } from './db/database.js';
import {
  createManagedUser,
  deactivateManagedUser,
  listManagedUsers,
} from './auth/user-administration.js';
import {
  findChangePlan,
  findChangePlanApproval,
  listApprovedChangePlans,
  saveApprovedChangePlan,
} from './db/change-plan-repository.js';
import {
  createPreparedSyncRun,
  findPreparedSyncRun,
  SyncRunPersistenceConflictError,
} from './db/sync-run-repository.js';
import {
  readStoredSyncRunProgress,
  listStoredSyncRunsForUser,
  StoredSyncRunNotFoundError,
} from './db/sync-run-lifecycle-repository.js';
import { executeStoredDescriptionRun } from './synchronization/description-run-orchestrator.js';
import { executeStoredProductCreateRun } from './synchronization/product-create-run-orchestrator.js';
import {
  createSupplierMappingProfile,
  findSupplierMappingProfile,
  listSupplierMappingProfiles,
  updateSupplierMappingProfile,
} from './db/supplier-mapping-profile-repository.js';
import { buildPrestaShopMatchTargetIndex } from './adapters/prestashop/match-target-index.js';
import { readConflictDestinationSnapshots } from './adapters/prestashop/conflict-destination-snapshots.js';
import {
  findManualMatchDecision,
  listLatestManualMatchDecisions,
  saveManualMatchDecision,
} from './db/manual-match-decision-repository.js';
import {
  listLatestConflictDecisions,
  saveConflictDecision,
} from './db/conflict-decision-repository.js';

const environment = loadEnvironment();
const prestaShopEnvironment = loadPrestaShopWriteEnvironment();
const creationEnvironment = loadPrestaShopCreationSpikeEnvironment();
const database = createDatabase(environment);
const prestaShopConnection = {
  baseUrl: prestaShopEnvironment.PRESTASHOP_BASE_URL,
  apiKey: prestaShopEnvironment.PRESTASHOP_WRITE_API_KEY,
  languageId: prestaShopEnvironment.PRESTASHOP_LANGUAGE_ID,
};
const prestaShopReadConnection = {
  baseUrl: prestaShopEnvironment.PRESTASHOP_BASE_URL,
  apiKey: prestaShopEnvironment.PRESTASHOP_API_KEY,
  languageId: prestaShopEnvironment.PRESTASHOP_LANGUAGE_ID,
};
const app = createApp({
  importPreview: {
    productCreationDefaults: {
      languageId: creationEnvironment.PRESTASHOP_LANGUAGE_ID,
      shopId: creationEnvironment.PRESTASHOP_TEST_SHOP_ID,
      categoryId: creationEnvironment.PRESTASHOP_TEST_CATEGORY_ID,
      taxRulesGroupId: creationEnvironment.PRESTASHOP_TEST_TAX_RULES_GROUP_ID,
    },
    loadMatchTargets: () =>
      buildPrestaShopMatchTargetIndex(prestaShopReadConnection),
    listLatestMatchDecisions: (importRunId, actorUserId) =>
      listLatestManualMatchDecisions(database, {
        importRunId,
        actorUserId,
      }),
    loadConflictDestinationSnapshots: (destinations) =>
      readConflictDestinationSnapshots(
        prestaShopReadConnection,
        destinations,
        prestaShopEnvironment.PRESTASHOP_WEIGHT_UNIT,
      ),
    saveConflictDecision: (decision) =>
      saveConflictDecision(database, decision),
    listLatestConflictDecisions: (importRunId, actorUserId) =>
      listLatestConflictDecisions(database, { importRunId, actorUserId }),
    saveApprovedChangePlan: (plan, approval) =>
      saveApprovedChangePlan(database, plan, approval),
  },
  supplierMappingProfiles: {
    listProfiles: () => listSupplierMappingProfiles(database),
    findProfile: (profileId) => findSupplierMappingProfile(database, profileId),
    createProfile: (profile, actorUserId) =>
      createSupplierMappingProfile(database, profile, actorUserId),
    updateProfile: (profile, actorUserId, expectedVersion) =>
      updateSupplierMappingProfile(
        database,
        profile,
        actorUserId,
        expectedVersion,
      ),
  },
  manualMatchDecisions: {
    findDecision: (decisionId) => findManualMatchDecision(database, decisionId),
    saveDecision: (decision) => saveManualMatchDecision(database, decision),
    listLatestDecisions: (importRunId, actorUserId) =>
      listLatestManualMatchDecisions(database, {
        importRunId,
        actorUserId,
      }),
  },
  authenticationApi: {
    login: (email, password) => loginWithPassword(database, email, password),
    authenticate: (token) => authenticateToken(database, token),
    logout: (token) => logoutSession(database, token),
    secureCookies: environment.AUTH_COOKIE_SECURE,
  },
  userAdministration: {
    listUsers: (actor) => listManagedUsers(database, actor),
    createUser: (actor, input) => createManagedUser(database, actor, input),
    deactivateUser: (actor, targetUserId) =>
      deactivateManagedUser(database, actor, targetUserId),
  },
  synchronization: {
    listApprovedPlans: (actorUserId) =>
      listApprovedChangePlans(database, actorUserId),
    listRuns: (actorUserId) => listStoredSyncRunsForUser(database, actorUserId),
    findPlan: (planId) => findChangePlan(database, planId),
    prepareRun: async (planId, actorUserId, requestId) => {
      const approval = await findChangePlanApproval(database, planId);
      if (!approval || approval.actorUserId !== actorUserId) return null;

      const existing = await findPreparedSyncRun(database, requestId);
      if (existing) {
        if (
          existing.planId !== planId ||
          existing.initiatedByUserId !== actorUserId
        ) {
          throw new SyncRunPersistenceConflictError(
            'Kommando-id findes allerede med et andet indhold.',
          );
        }
        return existing;
      }

      return createPreparedSyncRun(database, planId, {
        runId: requestId,
        initiatedByUserId: actorUserId,
        preparedAt: new Date().toISOString(),
        retryOfRunId: null,
      });
    },
    prepareRetry: async (sourceRunId, actorUserId, requestId) => {
      const source = await database
        .selectFrom('sync_runs')
        .select(['plan_id', 'initiated_by_user_id'])
        .where('id', '=', sourceRunId)
        .executeTakeFirst();
      if (!source || source.initiated_by_user_id !== actorUserId) return null;

      const existing = await findPreparedSyncRun(database, requestId);
      if (existing) {
        if (
          existing.planId !== source.plan_id ||
          existing.initiatedByUserId !== actorUserId ||
          existing.retryOfRunId !== sourceRunId
        ) {
          throw new SyncRunPersistenceConflictError(
            'Kommando-id findes allerede med et andet indhold.',
          );
        }
        return existing;
      }

      return createPreparedSyncRun(database, source.plan_id, {
        runId: requestId,
        initiatedByUserId: actorUserId,
        preparedAt: new Date().toISOString(),
        retryOfRunId: sourceRunId,
      });
    },
    findRun: async (runId) => {
      try {
        return await readStoredSyncRunProgress(database, runId);
      } catch (error) {
        if (error instanceof StoredSyncRunNotFoundError) return null;
        throw error;
      }
    },
    executeRun: async (runId, actorUserId) => {
      const run = await database
        .selectFrom('sync_runs')
        .select('initiated_by_user_id')
        .where('id', '=', runId)
        .executeTakeFirst();
      if (!run || run.initiated_by_user_id !== actorUserId) return null;

      const actions = await database
        .selectFrom('sync_run_actions')
        .select('action_type')
        .where('run_id', '=', runId)
        .orderBy('action_index')
        .execute();
      if (
        actions.length === 1 &&
        actions[0]?.action_type === 'product-create'
      ) {
        if (!creationEnvironment.PRESTASHOP_PRODUCT_CREATE_ENABLED) {
          throw new Error(
            'Produktoprettelse er låst, indtil den særskilte live-verifikation er gennemført.',
          );
        }
        return executeStoredProductCreateRun({
          database,
          connection: prestaShopConnection,
          weightUnit: prestaShopEnvironment.PRESTASHOP_WEIGHT_UNIT,
          runId,
          actorUserId,
        });
      }
      return executeStoredDescriptionRun({
        database,
        connection: prestaShopConnection,
        runId,
        actorUserId,
      });
    },
  },
});

const server = app.listen(environment.PORT, () => {
  console.log(`ProductSync API lytter på http://localhost:${environment.PORT}`);
});

let shuttingDown = false;
async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Modtog ${signal}; ProductSync API lukker ned.`);

  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  await database.destroy();
}

process.once('SIGINT', () => {
  void shutdown('SIGINT').catch(() => {
    console.error('ProductSync API kunne ikke lukke kontrolleret ned.');
    process.exitCode = 1;
  });
});
process.once('SIGTERM', () => {
  void shutdown('SIGTERM').catch(() => {
    console.error('ProductSync API kunne ikke lukke kontrolleret ned.');
    process.exitCode = 1;
  });
});

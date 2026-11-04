import express from 'express';
import type { RequestHandler } from 'express';
import {
  createSynchronizationRouter,
  type SynchronizationApiDependencies,
} from './api/synchronization-routes.js';
import {
  createAuthenticationRouter,
  createSessionAuthenticationMiddleware,
  type AuthenticationHttpDependencies,
} from './auth/auth-http.js';
import {
  createUserAdministrationRouter,
  type UserAdministrationHttpDependencies,
} from './auth/user-administration-http.js';
import {
  createImportPreviewRouter,
  type ImportPreviewApiDependencies,
} from './api/import-preview-routes.js';
import {
  createSupplierMappingProfileRouter,
  type SupplierMappingProfileApiDependencies,
} from './api/supplier-mapping-profile-routes.js';
import {
  createManualMatchDecisionRouter,
  type ManualMatchDecisionApiDependencies,
} from './api/manual-match-decision-routes.js';

export function createApp(
  options: {
    synchronization?: SynchronizationApiDependencies;
    authentication?: RequestHandler;
    authenticationApi?: AuthenticationHttpDependencies;
    userAdministration?: UserAdministrationHttpDependencies;
    importPreview?: boolean | ImportPreviewApiDependencies;
    supplierMappingProfiles?: SupplierMappingProfileApiDependencies;
    manualMatchDecisions?: ManualMatchDecisionApiDependencies;
  } = {},
) {
  const app = express();

  app.use(express.json({ limit: '1mb' }));
  app.get('/health', (_request, response) => {
    response.json({ status: 'ok' });
  });
  if (options.authenticationApi) {
    app.use(
      createSessionAuthenticationMiddleware(
        options.authenticationApi.authenticate,
      ),
    );
    app.use('/api/auth', createAuthenticationRouter(options.authenticationApi));
  }
  if (options.userAdministration) {
    if (!options.authenticationApi) {
      throw new Error('Brugeradministration kræver sessionautentificering.');
    }
    app.use(
      '/api/admin',
      createUserAdministrationRouter(options.userAdministration),
    );
  }
  if (options.importPreview) {
    if (!options.authenticationApi) {
      throw new Error('Importforhåndsvisning kræver sessionautentificering.');
    }
    app.use(
      '/api',
      createImportPreviewRouter(
        typeof options.importPreview === 'object'
          ? options.importPreview
          : undefined,
      ),
    );
  }
  if (options.supplierMappingProfiles) {
    if (!options.authenticationApi) {
      throw new Error('Leverandørprofiler kræver sessionautentificering.');
    }
    app.use(
      '/api',
      createSupplierMappingProfileRouter(options.supplierMappingProfiles),
    );
  }
  if (options.manualMatchDecisions) {
    if (!options.authenticationApi) {
      throw new Error('Manuelle matchbeslutninger kræver sessionautentificering.');
    }
    app.use(
      '/api',
      createManualMatchDecisionRouter(options.manualMatchDecisions),
    );
  }
  if (options.synchronization) {
    if (!options.authenticationApi && options.authentication) {
      app.use(options.authentication);
    }
    app.use('/api', createSynchronizationRouter(options.synchronization));
  }

  app.use(
    (
      _error: unknown,
      _request: express.Request,
      response: express.Response,
      next: express.NextFunction,
    ) => {
      void next;
      response.status(500).json({ code: 'INTERNAL_SERVER_ERROR' });
    },
  );

  return app;
}

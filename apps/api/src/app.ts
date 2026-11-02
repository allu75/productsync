import express from 'express';
import type { RequestHandler } from 'express';
import {
  createSynchronizationRouter,
  type SynchronizationApiDependencies,
} from './api/synchronization-routes.js';

export function createApp(
  options: {
    synchronization?: SynchronizationApiDependencies;
    authentication?: RequestHandler;
  } = {},
) {
  const app = express();

  app.use(express.json());
  app.get('/health', (_request, response) => {
    response.json({ status: 'ok' });
  });
  if (options.synchronization) {
    if (options.authentication) app.use(options.authentication);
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

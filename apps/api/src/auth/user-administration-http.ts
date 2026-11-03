import { Router, type Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedUser } from './auth-service.js';
import { emailAddressSchema, passwordSchema } from './credentials.js';
import {
  ManagedUserNotFoundError,
  type ManagedUser,
  UserAdministrationForbiddenError,
} from './user-administration.js';
import {
  UserPersistenceConflictError,
  userRoleSchema,
} from './user-repository.js';

const identifierSchema = z.string().trim().min(1).max(128);
const createUserRequestSchema = z
  .object({
    email: emailAddressSchema,
    password: passwordSchema,
    role: userRoleSchema,
  })
  .strict();
const deactivateUserRequestSchema = z
  .object({ active: z.literal(false) })
  .strict();

export type UserAdministrationHttpDependencies = {
  listUsers: (actor: AuthenticatedUser) => Promise<ManagedUser[]>;
  createUser: (
    actor: AuthenticatedUser,
    input: { email: string; password: string; role: 'admin' | 'operator' },
  ) => Promise<ManagedUser>;
  deactivateUser: (
    actor: AuthenticatedUser,
    targetUserId: string,
  ) => Promise<ManagedUser>;
};

function authenticatedUser(response: Response) {
  return response.locals.authenticatedUser as AuthenticatedUser | undefined;
}

function requireAdmin(response: Response) {
  const actor = authenticatedUser(response);
  if (!actor) {
    response.status(401).json({ code: 'AUTHENTICATION_REQUIRED' });
    return null;
  }
  if (actor.role !== 'admin') {
    response.status(403).json({ code: 'ADMIN_ROLE_REQUIRED' });
    return null;
  }
  return actor;
}

function handleAdministrationError(
  error: unknown,
  response: Response,
): boolean {
  if (error instanceof UserPersistenceConflictError) {
    response.status(409).json({ code: 'USER_ALREADY_EXISTS' });
    return true;
  }
  if (error instanceof ManagedUserNotFoundError) {
    response.status(404).json({ code: 'USER_NOT_FOUND' });
    return true;
  }
  if (error instanceof UserAdministrationForbiddenError) {
    response.status(403).json({ code: error.code });
    return true;
  }
  return false;
}

export function createUserAdministrationRouter(
  dependencies: UserAdministrationHttpDependencies,
): Router {
  const router = Router();

  router.get('/users', async (_request, response) => {
    const actor = requireAdmin(response);
    if (!actor) return;
    response.json({ users: await dependencies.listUsers(actor) });
  });

  router.post('/users', async (request, response) => {
    const actor = requireAdmin(response);
    if (!actor) return;
    const input = createUserRequestSchema.safeParse(request.body);
    if (!input.success) {
      response.status(422).json({ code: 'INVALID_USER_CREATE_REQUEST' });
      return;
    }
    try {
      const user = await dependencies.createUser(actor, input.data);
      response.status(201).json({ user });
    } catch (error) {
      if (!handleAdministrationError(error, response)) throw error;
    }
  });

  router.patch('/users/:userId/status', async (request, response) => {
    const actor = requireAdmin(response);
    if (!actor) return;
    const userId = identifierSchema.safeParse(request.params.userId);
    const command = deactivateUserRequestSchema.safeParse(request.body);
    if (!userId.success || !command.success) {
      response.status(422).json({ code: 'INVALID_USER_STATUS_REQUEST' });
      return;
    }
    try {
      const user = await dependencies.deactivateUser(actor, userId.data);
      response.json({ user });
    } catch (error) {
      if (!handleAdministrationError(error, response)) throw error;
    }
  });

  return router;
}

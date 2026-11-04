import { randomUUID } from 'node:crypto';
import { Router, type Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedUser } from '../auth/auth-service.js';
import type {
  StoredSupplierMappingProfile,
} from '../db/supplier-mapping-profile-repository.js';
import { SupplierMappingProfileConflictError } from '../db/supplier-mapping-profile-repository.js';
import {
  supplierMappingProfileSchema,
  type SupplierMappingProfile,
} from '../importing/mapping-profile.js';

const profileIdSchema = z.string().trim().min(1).max(128);
const profileDocumentSchema = supplierMappingProfileSchema
  .omit({ profileId: true })
  .extend({ name: z.string().trim().min(1).max(120) })
  .strict();
const updateProfileRequestSchema = profileDocumentSchema
  .extend({ expectedVersion: z.number().int().min(1) })
  .strict();

export type SupplierMappingProfileApiDependencies = {
  listProfiles: () => Promise<StoredSupplierMappingProfile[]>;
  findProfile: (
    profileId: string,
  ) => Promise<StoredSupplierMappingProfile | null>;
  createProfile: (
    profile: SupplierMappingProfile,
    actorUserId: string,
  ) => Promise<StoredSupplierMappingProfile>;
  updateProfile: (
    profile: SupplierMappingProfile,
    actorUserId: string,
    expectedVersion: number,
  ) => Promise<StoredSupplierMappingProfile>;
  createProfileId?: () => string;
};

function authenticatedUser(response: Response) {
  return response.locals.authenticatedUser as AuthenticatedUser | undefined;
}

function requireAuthenticatedUser(response: Response) {
  const actor = authenticatedUser(response);
  if (!actor) {
    response.status(401).json({ code: 'AUTHENTICATION_REQUIRED' });
    return null;
  }
  return actor;
}

function handleProfileError(error: unknown, response: Response): boolean {
  if (error instanceof SupplierMappingProfileConflictError) {
    response.status(409).json({ code: error.code });
    return true;
  }
  return false;
}

export function createSupplierMappingProfileRouter(
  dependencies: SupplierMappingProfileApiDependencies,
): Router {
  const router = Router();

  router.get('/supplier-mapping-profiles', async (_request, response) => {
    if (!requireAuthenticatedUser(response)) return;
    response.json({ profiles: await dependencies.listProfiles() });
  });

  router.get(
    '/supplier-mapping-profiles/:profileId',
    async (request, response) => {
      if (!requireAuthenticatedUser(response)) return;
      const profileId = profileIdSchema.safeParse(request.params.profileId);
      if (!profileId.success) {
        response.status(422).json({ code: 'INVALID_MAPPING_PROFILE_ID' });
        return;
      }
      const profile = await dependencies.findProfile(profileId.data);
      if (!profile) {
        response.status(404).json({ code: 'MAPPING_PROFILE_NOT_FOUND' });
        return;
      }
      response.json({ profile });
    },
  );

  router.post('/supplier-mapping-profiles', async (request, response) => {
    const actor = requireAuthenticatedUser(response);
    if (!actor) return;
    const input = profileDocumentSchema.safeParse(request.body);
    if (!input.success) {
      response.status(422).json({ code: 'INVALID_MAPPING_PROFILE_REQUEST' });
      return;
    }
    try {
      const profile = await dependencies.createProfile(
        {
          profileId: dependencies.createProfileId?.() ?? randomUUID(),
          ...input.data,
        },
        actor.userId,
      );
      response.status(201).json({ profile });
    } catch (error) {
      if (!handleProfileError(error, response)) throw error;
    }
  });

  router.put(
    '/supplier-mapping-profiles/:profileId',
    async (request, response) => {
      const actor = requireAuthenticatedUser(response);
      if (!actor) return;
      const profileId = profileIdSchema.safeParse(request.params.profileId);
      const input = updateProfileRequestSchema.safeParse(request.body);
      if (!profileId.success || !input.success) {
        response.status(422).json({ code: 'INVALID_MAPPING_PROFILE_REQUEST' });
        return;
      }
      const { expectedVersion, ...document } = input.data;
      try {
        const profile = await dependencies.updateProfile(
          { profileId: profileId.data, ...document },
          actor.userId,
          expectedVersion,
        );
        response.json({ profile });
      } catch (error) {
        if (!handleProfileError(error, response)) throw error;
      }
    },
  );

  return router;
}

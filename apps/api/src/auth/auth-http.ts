import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import {
  type AuthenticatedUser,
  InvalidCredentialsError,
  type LoginResult,
} from './auth-service.js';
import { emailAddressSchema } from './credentials.js';
import {
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from './session-token.js';

const loginRequestSchema = z
  .object({
    email: emailAddressSchema,
    password: z.string().min(1).max(128),
  })
  .strict();

export type AuthenticationHttpDependencies = {
  login: (email: string, password: string) => Promise<LoginResult>;
  authenticate: (token: string) => Promise<AuthenticatedUser | null>;
  logout: (token: string) => Promise<void>;
  secureCookies: boolean;
};

export function readSessionToken(cookieHeader: string | undefined) {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const separator = part.indexOf('=');
    if (separator === -1) continue;
    const name = part.slice(0, separator).trim();
    if (name !== SESSION_COOKIE_NAME) continue;
    try {
      const value = decodeURIComponent(part.slice(separator + 1).trim());
      return /^[A-Za-z0-9_-]{43}$/.test(value) ? value : null;
    } catch {
      return null;
    }
  }
  return null;
}

export function createSessionAuthenticationMiddleware(
  authenticate: AuthenticationHttpDependencies['authenticate'],
): RequestHandler {
  return async (request, response, next) => {
    const token = readSessionToken(request.headers.cookie);
    if (token) {
      const user = await authenticate(token);
      if (user) {
        response.locals.actor = {
          userId: user.userId,
          role: user.role,
        };
        response.locals.authenticatedUser = user;
      }
    }
    next();
  };
}

export function createAuthenticationRouter(
  dependencies: AuthenticationHttpDependencies,
): Router {
  const router = Router();
  const cookieOptions = getSessionCookieOptions(dependencies.secureCookies);

  router.post('/login', async (request, response) => {
    const input = loginRequestSchema.safeParse(request.body);
    if (!input.success) {
      response.status(422).json({ code: 'INVALID_LOGIN_REQUEST' });
      return;
    }

    try {
      const result = await dependencies.login(
        input.data.email,
        input.data.password,
      );
      response.cookie(SESSION_COOKIE_NAME, result.token, cookieOptions);
      response.status(200).json({ user: result.user });
    } catch (error) {
      if (error instanceof InvalidCredentialsError) {
        response.status(401).json({ code: 'INVALID_CREDENTIALS' });
        return;
      }
      throw error;
    }
  });

  router.get('/session', (request, response) => {
    void request;
    const user = response.locals.authenticatedUser as
      AuthenticatedUser | undefined;
    if (!user) {
      response.status(401).json({ code: 'AUTHENTICATION_REQUIRED' });
      return;
    }
    response.json({ user });
  });

  router.post('/logout', async (request, response) => {
    const token = readSessionToken(request.headers.cookie);
    if (token) await dependencies.logout(token);
    response.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: cookieOptions.httpOnly,
      sameSite: cookieOptions.sameSite,
      secure: cookieOptions.secure,
      path: cookieOptions.path,
    });
    response.status(204).end();
  });

  return router;
}

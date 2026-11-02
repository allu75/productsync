import { createHash, randomBytes, randomUUID } from 'node:crypto';

export const SESSION_COOKIE_NAME = 'productsync_session';
export const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

export interface SessionToken {
  sessionId: string;
  token: string;
  tokenHash: string;
}

export interface SessionCookieOptions {
  httpOnly: true;
  sameSite: 'strict';
  secure: boolean;
  path: '/';
  maxAge: number;
}

export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

export function createSessionToken(): SessionToken {
  const token = randomBytes(32).toString('base64url');

  return {
    sessionId: randomUUID(),
    token,
    tokenHash: hashSessionToken(token),
  };
}

export function getSessionCookieOptions(secure: boolean): SessionCookieOptions {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure,
    path: '/',
    maxAge: SESSION_DURATION_MS,
  };
}

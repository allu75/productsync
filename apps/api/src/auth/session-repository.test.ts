import type { Selectable } from 'kysely';
import { describe, expect, it } from 'vitest';
import type { UserSessions } from '../db/generated.js';
import {
  decodeSessionRow,
  encodeSessionRow,
  StoredSessionInvalidError,
  type StoredSession,
} from './session-repository.js';

function session(): StoredSession {
  return {
    id: 'session-1',
    userId: 'user-1',
    tokenHash: 'a'.repeat(64),
    createdAt: new Date('2026-11-03T09:00:00.000Z'),
    expiresAt: new Date('2026-11-03T17:00:00.000Z'),
    revokedAt: null,
  };
}

describe('session repository codec', () => {
  it('round-trips a valid session', () => {
    const value = session();
    const encoded = encodeSessionRow(value);

    expect(decodeSessionRow(encoded as Selectable<UserSessions>)).toEqual(
      value,
    );
  });

  it('accepts a revocation after session creation', () => {
    const value = {
      ...session(),
      revokedAt: new Date('2026-11-03T10:00:00.000Z'),
    };

    expect(
      decodeSessionRow(encodeSessionRow(value) as Selectable<UserSessions>),
    ).toEqual(value);
  });

  it('rejects expiry before creation', () => {
    expect(() =>
      encodeSessionRow({
        ...session(),
        expiresAt: new Date('2026-11-03T08:00:00.000Z'),
      }),
    ).toThrow(StoredSessionInvalidError);
  });

  it('rejects revocation before creation', () => {
    const encoded = encodeSessionRow(session());

    expect(() =>
      decodeSessionRow({
        ...encoded,
        revoked_at: new Date('2026-11-03T08:00:00.000Z'),
      } as Selectable<UserSessions>),
    ).toThrow(StoredSessionInvalidError);
  });
});

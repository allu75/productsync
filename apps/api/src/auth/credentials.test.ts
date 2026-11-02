import { describe, expect, it } from 'vitest';
import {
  hashPassword,
  normalizeEmailAddress,
  passwordSchema,
  verifyPassword,
} from './credentials.js';

describe('credentials', () => {
  it('normalizes a valid email address', () => {
    expect(normalizeEmailAddress('  Admin@Example.COM ')).toBe(
      'admin@example.com',
    );
  });

  it('rejects invalid email addresses and short passwords', () => {
    expect(() => normalizeEmailAddress('not-an-email')).toThrow();
    expect(passwordSchema.safeParse('too-short').success).toBe(false);
  });

  it('uses random salts and never stores the plaintext password', async () => {
    const password = 'a-long-test-password';
    const firstHash = await hashPassword(password);
    const secondHash = await hashPassword(password);

    expect(firstHash).not.toBe(secondHash);
    expect(firstHash).not.toContain(password);
  });

  it('verifies only the correct password', async () => {
    const storedHash = await hashPassword('correct-test-password');

    await expect(
      verifyPassword('correct-test-password', storedHash),
    ).resolves.toBe(true);
    await expect(
      verifyPassword('incorrect-test-password', storedHash),
    ).resolves.toBe(false);
  });

  it('rejects malformed or unsupported stored hashes safely', async () => {
    await expect(verifyPassword('any-password-value', 'invalid')).resolves.toBe(
      false,
    );
    await expect(
      verifyPassword('any-password-value', 'scrypt$1$8$1$c2FsdA$aW52YWxpZA'),
    ).resolves.toBe(false);
  });
});

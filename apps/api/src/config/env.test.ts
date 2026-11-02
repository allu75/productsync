import { describe, expect, it } from 'vitest';
import { loadEnvironment } from './env.js';

const baseEnvironment = {
  DB_HOST: '127.0.0.1',
  DB_NAME: 'productsync_test',
  DB_USER: 'productsync_app',
  DB_PASSWORD: 'local-test-value',
};

describe('API environment', () => {
  it('parses an explicit local insecure-cookie setting', () => {
    expect(
      loadEnvironment({
        ...baseEnvironment,
        AUTH_COOKIE_SECURE: 'false',
      }).AUTH_COOKIE_SECURE,
    ).toBe(false);
  });

  it('parses an explicit HTTPS cookie setting', () => {
    expect(
      loadEnvironment({
        ...baseEnvironment,
        AUTH_COOKIE_SECURE: 'true',
      }).AUTH_COOKIE_SECURE,
    ).toBe(true);
  });

  it('rejects a missing or ambiguous cookie setting', () => {
    expect(() => loadEnvironment(baseEnvironment)).toThrow();
    expect(() =>
      loadEnvironment({
        ...baseEnvironment,
        AUTH_COOKIE_SECURE: 'yes',
      }),
    ).toThrow();
  });
});

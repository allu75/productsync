import { describe, expect, it } from 'vitest';
import { normalizeEan, normalizeSku } from './identifiers.js';

describe('normalizeEan', () => {
  it.each(['5701234567899', '96385074', '01234565'])(
    'accepts valid EAN and preserves leading zeroes for %s',
    (ean) => {
      expect(normalizeEan(`  ${ean}  `)).toEqual({
        usable: true,
        value: ean,
        reason: null,
      });
    },
  );

  it('distinguishes missing, invalid format and invalid check digit', () => {
    expect(normalizeEan(' ')).toMatchObject({ reason: 'missing' });
    expect(normalizeEan('ABC')).toMatchObject({ reason: 'invalid-format' });
    expect(normalizeEan('5701234567893')).toMatchObject({
      reason: 'invalid-check-digit',
    });
  });
});

describe('normalizeSku', () => {
  it('only removes outer whitespace and preserves case and leading zeroes', () => {
    expect(normalizeSku('  00Ab-c  ')).toBe('00Ab-c');
    expect(normalizeSku('00ab-c')).not.toBe(normalizeSku('00Ab-c'));
  });

  it('treats empty text as missing', () => {
    expect(normalizeSku(null)).toBeNull();
    expect(normalizeSku('   ')).toBeNull();
  });
});

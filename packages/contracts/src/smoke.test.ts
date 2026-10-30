import { describe, expect, it } from 'vitest';
import { z } from 'zod';

describe('contracts workspace', () => {
  it('runs Zod validation', () => {
    expect(z.string().safeParse('ProductSync').success).toBe(true);
  });
});

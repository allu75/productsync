import { describe, expect, it } from 'vitest';
import type { VariantMatchResult } from './variant-matcher.js';
import {
  manualMatchCommandSchema,
  recordManualMatchDecision,
} from './manual-match-decision.js';

const ambiguousMatch: VariantMatchResult = {
  candidateKey: 'group:G-1',
  sourceVariantIndex: 0,
  sourceRecordIndex: 4,
  status: 'ambiguous',
  reason: 'IDENTIFIERS_CONFLICT',
  destination: null,
  candidates: [
    { productId: 10, variantId: 101, ean: '5701234567899', sku: 'SKU-A' },
    { productId: 10, variantId: 102, ean: '5012345678900', sku: 'SKU-B' },
  ],
  normalizedIdentifiers: {
    ean: '5701234567899',
    sku: 'SKU-B',
    eanValidation: 'valid',
  },
};

const audit = {
  decisionId: 'decision-1',
  importRunId: 'run-1',
  actorUserId: 'user-7',
  decidedAt: '2026-11-01T20:15:00+01:00',
};

describe('manualMatchCommandSchema', () => {
  it('requires a destination only when an existing variant is selected', () => {
    expect(
      manualMatchCommandSchema.safeParse({
        action: 'select-existing',
        destination: null,
        note: null,
      }).success,
    ).toBe(false);
    expect(
      manualMatchCommandSchema.safeParse({
        action: 'create-new',
        destination: { productId: 10, variantId: 101 },
        note: null,
      }).success,
    ).toBe(false);
  });

  it('rejects unknown fields and empty notes', () => {
    expect(
      manualMatchCommandSchema.safeParse({
        action: 'ignore',
        destination: null,
        note: ' ',
      }).success,
    ).toBe(false);
    expect(
      manualMatchCommandSchema.safeParse({
        action: 'ignore',
        destination: null,
        note: null,
        actorUserId: 'forged-user',
      }).success,
    ).toBe(false);
  });
});

describe('recordManualMatchDecision', () => {
  it('records a selected destination with server-owned audit context', () => {
    expect(
      recordManualMatchDecision(
        ambiguousMatch,
        {
          action: 'select-existing',
          destination: { productId: 10, variantId: 102 },
          note: 'SKU svarer til leverandørens variant.',
        },
        audit,
      ),
    ).toMatchObject({
      ...audit,
      candidateKey: 'group:G-1',
      sourceVariantIndex: 0,
      sourceRecordIndex: 4,
      action: 'select-existing',
      destination: { productId: 10, variantId: 102 },
      automaticMatchSnapshot: {
        status: 'ambiguous',
        reason: 'IDENTIFIERS_CONFLICT',
      },
    });
  });

  it.each(['create-new', 'ignore'] as const)(
    'records the %s outcome without a destination',
    (action) => {
      const decision = recordManualMatchDecision(
        ambiguousMatch,
        { action, destination: null, note: null },
        audit,
      );
      expect(decision).toMatchObject({ action, destination: null });
    },
  );

  it('keeps an immutable snapshot of the automatic match basis', () => {
    const decision = recordManualMatchDecision(
      ambiguousMatch,
      { action: 'ignore', destination: null, note: null },
      audit,
    );
    ambiguousMatch.candidates[0]!.sku = 'CHANGED-LATER';
    expect(decision.automaticMatchSnapshot.candidates[0]!.sku).toBe('SKU-A');
  });

  it('rejects invalid server audit context', () => {
    expect(() =>
      recordManualMatchDecision(
        ambiguousMatch,
        { action: 'ignore', destination: null, note: null },
        { ...audit, actorUserId: '', decidedAt: 'not-a-date' },
      ),
    ).toThrow();
  });
});

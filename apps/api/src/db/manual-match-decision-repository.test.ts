import type { Selectable } from 'kysely';
import { describe, expect, it } from 'vitest';
import { recordManualMatchDecision } from '../matching/manual-match-decision.js';
import type { VariantMatchResult } from '../matching/variant-matcher.js';
import type { ManualMatchDecisions } from './generated.js';
import {
  decodeManualMatchDecisionRow,
  encodeManualMatchDecisionRow,
  selectLatestManualMatchDecisions,
  StoredManualMatchDecisionInvalidError,
} from './manual-match-decision-repository.js';

const automaticMatch: VariantMatchResult = {
  candidateKey: 'group:FAMILY-10',
  sourceVariantIndex: 1,
  sourceRecordIndex: 2,
  status: 'unmatched',
  reason: 'NO_IDENTIFIER_MATCH',
  destination: null,
  candidates: [],
  normalizedIdentifiers: {
    ean: null,
    sku: 'ITEM-10-RED',
    eanValidation: 'missing',
  },
};

const decision = recordManualMatchDecision(
  automaticMatch,
  {
    action: 'select-existing',
    destination: { productId: 3, variantId: 42 },
    note: 'Medarbejderen kontrollerede varianten manuelt.',
  },
  {
    decisionId: 'decision-1',
    importRunId: 'import-1',
    actorUserId: 'user-1',
    decidedAt: '2026-11-04T14:30:00+01:00',
  },
);

describe('manual match decision persistence codec', () => {
  it('round-trips an auditable decision and normalizes its timestamp', () => {
    const row = encodeManualMatchDecisionRow(decision);

    expect(
      decodeManualMatchDecisionRow(row as Selectable<ManualMatchDecisions>),
    ).toEqual({
      ...decision,
      decidedAt: '2026-11-04T13:30:00.000Z',
    });
  });

  it('accepts JSON parsed by the MySQL driver', () => {
    const row = encodeManualMatchDecisionRow(decision);

    expect(
      decodeManualMatchDecisionRow({
        ...row,
        automatic_match_snapshot_json: JSON.parse(
          row.automatic_match_snapshot_json,
        ),
      } as Selectable<ManualMatchDecisions>).automaticMatchSnapshot,
    ).toEqual(automaticMatch);
  });

  it('rejects a snapshot belonging to another candidate', () => {
    const row = encodeManualMatchDecisionRow(decision);

    expect(() =>
      decodeManualMatchDecisionRow({
        ...row,
        automatic_match_snapshot_json: JSON.stringify({
          ...automaticMatch,
          candidateKey: 'group:OTHER',
        }),
      } as Selectable<ManualMatchDecisions>),
    ).toThrow(StoredManualMatchDecisionInvalidError);
  });

  it('rejects a destination that contradicts the stored action', () => {
    const row = encodeManualMatchDecisionRow(decision);

    expect(() =>
      decodeManualMatchDecisionRow({
        ...row,
        action: 'ignore',
      } as Selectable<ManualMatchDecisions>),
    ).toThrow(StoredManualMatchDecisionInvalidError);
  });
});

describe('latest manual match decisions', () => {
  it('keeps only the latest append-only choice per source variant', () => {
    const older = { ...decision, decisionId: 'decision-a' };
    const newer = {
      ...decision,
      decisionId: 'decision-b',
      decidedAt: '2026-11-04T15:00:00.000Z',
      action: 'ignore' as const,
      destination: null,
      note: null,
    };
    expect(selectLatestManualMatchDecisions([newer, older])).toEqual([newer]);
  });

  it('does not mix decisions belonging to different source variants', () => {
    const other = {
      ...decision,
      decisionId: 'decision-other',
      sourceVariantIndex: 2,
      sourceRecordIndex: 3,
      automaticMatchSnapshot: {
        ...automaticMatch,
        sourceVariantIndex: 2,
        sourceRecordIndex: 3,
      },
    };
    expect(selectLatestManualMatchDecisions([other, decision])).toEqual([
      decision,
      other,
    ]);
  });
});

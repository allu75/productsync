import type { Selectable } from 'kysely';
import { describe, expect, it } from 'vitest';
import { compareField } from '../conflicts/field-comparison.js';
import { recordConflictDecision } from '../conflicts/conflict-decision.js';
import type { ConflictDecisions } from './generated.js';
import {
  decodeConflictDecisionRow,
  encodeConflictDecisionRow,
  StoredConflictDecisionInvalidError,
} from './conflict-decision-repository.js';

const decision = recordConflictDecision(
  compareField({
    field: 'weightGrams',
    existingValue: 200,
    supplierValue: 250,
    matchAssurance: 'manual-confirmed',
  }),
  { action: 'use-supplier', note: 'Kontrolleret mod leverandørarket.' },
  {
    decisionId: 'conflict-decision-1',
    importRunId: 'import-1',
    candidateKey: 'group:FAMILY-10',
    sourceVariantIndex: 1,
    destination: { productId: 20, variantId: 42 },
    actorUserId: 'user-1',
    decidedAt: '2026-11-05T14:30:00+01:00',
  },
);

describe('conflict decision persistence codec', () => {
  it('round-trips an auditable decision and normalizes its timestamp', () => {
    const row = encodeConflictDecisionRow(decision);
    expect(
      decodeConflictDecisionRow(row as Selectable<ConflictDecisions>),
    ).toEqual({ ...decision, decidedAt: '2026-11-05T13:30:00.000Z' });
  });

  it('accepts JSON already parsed by the MySQL driver', () => {
    const row = encodeConflictDecisionRow(decision);
    expect(
      decodeConflictDecisionRow({
        ...row,
        selected_value_json: JSON.parse(row.selected_value_json),
        comparison_snapshot_json: JSON.parse(row.comparison_snapshot_json),
      } as Selectable<ConflictDecisions>),
    ).toMatchObject({ selectedValue: 250, field: 'weightGrams' });
  });

  it('preserves a numeric-looking string already parsed by the MySQL driver', () => {
    const eanDecision = recordConflictDecision(
      compareField({
        field: 'ean',
        existingValue: null,
        supplierValue: '5701234567899',
        matchAssurance: 'manual-confirmed',
      }),
      { action: 'use-supplier', note: null },
      {
        decisionId: 'conflict-ean-1',
        importRunId: 'import-1',
        candidateKey: 'group:FAMILY-10',
        sourceVariantIndex: 1,
        destination: { productId: 20, variantId: 42 },
        actorUserId: 'user-1',
        decidedAt: '2026-11-05T14:30:00+01:00',
      },
    );
    const row = encodeConflictDecisionRow(eanDecision);

    expect(
      decodeConflictDecisionRow({
        ...row,
        selected_value_json: JSON.parse(row.selected_value_json),
        comparison_snapshot_json: JSON.parse(row.comparison_snapshot_json),
      } as Selectable<ConflictDecisions>),
    ).toMatchObject({
      selectedValue: '5701234567899',
      field: 'ean',
    });
  });

  it('rejects a selected value that contradicts the stored action', () => {
    const row = encodeConflictDecisionRow(decision);
    expect(() =>
      decodeConflictDecisionRow({
        ...row,
        selected_value_json: JSON.stringify(200),
      } as Selectable<ConflictDecisions>),
    ).toThrow(StoredConflictDecisionInvalidError);
  });

  it('rejects a snapshot belonging to another field', () => {
    const row = encodeConflictDecisionRow(decision);
    expect(() =>
      decodeConflictDecisionRow({
        ...row,
        field_name: 'ean',
      } as Selectable<ConflictDecisions>),
    ).toThrow(StoredConflictDecisionInvalidError);
  });
});

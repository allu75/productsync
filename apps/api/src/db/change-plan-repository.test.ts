import type { Selectable } from 'kysely';
import { describe, expect, it } from 'vitest';
import { approveChangePlan } from '../planning/change-plan-approval.js';
import { buildChangePlan } from '../planning/change-plan.js';
import type { ChangePlanApprovals, ChangePlans } from './generated.js';
import {
  ChangePlanPersistenceConflictError,
  decodeChangePlanApprovalRow,
  decodeChangePlanRow,
  encodeChangePlanApprovalRow,
  encodeChangePlanRow,
  StoredChangePlanInvalidError,
} from './change-plan-repository.js';

function plan() {
  return buildChangePlan({
    planId: 'plan-1',
    importRunId: 'run-1',
    createdAt: '2026-11-02T10:00:00+01:00',
    comparisons: [],
    decisions: [],
    creations: [],
  });
}

function approval() {
  const changePlan = plan();
  return approveChangePlan(
    changePlan,
    { confirmed: true, note: 'Planen er gennemgået.' },
    {
      approvalId: 'approval-1',
      actorUserId: 'user-1',
      approvedAt: '2026-11-02T10:05:00+01:00',
    },
  );
}

describe('change plan persistence codec', () => {
  it('round-trips a valid change plan', () => {
    const encoded = encodeChangePlanRow(plan());
    const decoded = decodeChangePlanRow(
      encoded as Selectable<ChangePlans>,
    );

    expect(decoded).toEqual(plan());
    expect(encoded.content_hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('accepts JSON already parsed by the MySQL driver', () => {
    const encoded = encodeChangePlanRow(plan());
    const row = {
      ...encoded,
      document_json: JSON.parse(encoded.document_json),
    } as Selectable<ChangePlans>;

    expect(decodeChangePlanRow(row)).toEqual(plan());
  });

  it('rejects a stored plan whose indexed fields disagree', () => {
    const encoded = encodeChangePlanRow(plan());
    const row = {
      ...encoded,
      import_run_id: 'different-run',
    } as Selectable<ChangePlans>;

    expect(() => decodeChangePlanRow(row)).toThrow(
      StoredChangePlanInvalidError,
    );
  });

  it('round-trips a valid approval and snapshot', () => {
    const value = approval();
    const encoded = encodeChangePlanApprovalRow(value);
    const decoded = decodeChangePlanApprovalRow(
      encoded as Selectable<ChangePlanApprovals>,
    );

    expect(decoded).toEqual({
      ...value,
      approvedAt: '2026-11-02T09:05:00.000Z',
    });
  });

  it('rejects a modified approval snapshot before encoding', () => {
    const value = approval();
    value.planSnapshot.summary.fieldChanges = 1;

    expect(() => encodeChangePlanApprovalRow(value)).toThrow(
      ChangePlanPersistenceConflictError,
    );
  });

  it('rejects a stored approval with a mismatching fingerprint', () => {
    const encoded = encodeChangePlanApprovalRow(approval());
    const row = {
      ...encoded,
      plan_fingerprint: '0'.repeat(64),
    } as Selectable<ChangePlanApprovals>;

    expect(() => decodeChangePlanApprovalRow(row)).toThrow(
      StoredChangePlanInvalidError,
    );
  });
});

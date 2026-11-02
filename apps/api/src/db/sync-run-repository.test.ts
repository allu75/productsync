import type { Selectable } from 'kysely';
import { describe, expect, it } from 'vitest';
import { compareField } from '../conflicts/field-comparison.js';
import { recordConflictDecision } from '../conflicts/conflict-decision.js';
import { approveChangePlan } from '../planning/change-plan-approval.js';
import { buildChangePlan } from '../planning/change-plan.js';
import { prepareSyncRun } from '../synchronization/sync-run.js';
import type { SyncRunActions, SyncRuns } from './generated.js';
import {
  decodePreparedSyncRunRows,
  encodePreparedSyncRunRows,
  StoredSyncRunInvalidError,
} from './sync-run-repository.js';

function preparedRun() {
  const comparison = compareField({
    field: 'description',
    existingValue: 'Gammel',
    supplierValue: 'Ny',
    matchAssurance: 'safe',
  });
  const destination = { productId: 20, variantId: null };
  const decision = recordConflictDecision(
    comparison,
    { action: 'use-supplier', note: 'Godkendt.' },
    {
      decisionId: 'decision-1',
      importRunId: 'import-1',
      candidateKey: 'supplier:wheel',
      sourceVariantIndex: 0,
      destination,
      actorUserId: 'reviewer-1',
      decidedAt: '2026-11-02T10:00:00Z',
    },
  );
  const plan = buildChangePlan({
    planId: 'plan-1',
    importRunId: 'import-1',
    createdAt: '2026-11-02T10:01:00Z',
    comparisons: [
      {
        candidateKey: 'supplier:wheel',
        sourceVariantIndex: 0,
        destination,
        comparison,
      },
    ],
    decisions: [decision],
    creations: [],
  });
  const approval = approveChangePlan(
    plan,
    { confirmed: true, note: null },
    {
      approvalId: 'approval-1',
      actorUserId: 'approver-1',
      approvedAt: '2026-11-02T10:02:00Z',
    },
  );
  return prepareSyncRun(plan, approval, {
    runId: 'sync-1',
    initiatedByUserId: 'operator-1',
    preparedAt: '2026-11-02T10:03:00.000Z',
    retryOfRunId: null,
  });
}

function rows() {
  const run = preparedRun();
  const encoded = encodePreparedSyncRunRows(run);
  return {
    run,
    runRow: encoded.run as Selectable<SyncRuns>,
    actionRows: encoded.actions as Selectable<SyncRunActions>[],
  };
}

describe('sync run persistence codec', () => {
  it('round-trips a prepared run and its actions', () => {
    const { run, runRow, actionRows } = rows();

    expect(decodePreparedSyncRunRows(runRow, actionRows, run)).toEqual(run);
  });

  it('accepts action JSON parsed by the MySQL driver', () => {
    const { run, runRow, actionRows } = rows();
    const parsedRows = actionRows.map((row) => ({
      ...row,
      source_variant_indexes_json: JSON.parse(
        row.source_variant_indexes_json as unknown as string,
      ),
      action_json: JSON.parse(row.action_json as unknown as string),
    })) as Selectable<SyncRunActions>[];

    expect(decodePreparedSyncRunRows(runRow, parsedRows, run)).toEqual(run);
  });

  it('accepts JSON object keys reordered by MySQL', () => {
    const { run, runRow, actionRows } = rows();
    const snapshot = JSON.parse(
      actionRows[0]!.action_json as unknown as string,
    ) as Record<string, unknown>;
    const reversed = Object.fromEntries(Object.entries(snapshot).reverse());
    actionRows[0] = { ...actionRows[0]!, action_json: reversed as never };

    expect(decodePreparedSyncRunRows(runRow, actionRows, run)).toEqual(run);
  });

  it('rejects a missing action', () => {
    const { run, runRow } = rows();

    expect(() => decodePreparedSyncRunRows(runRow, [], run)).toThrow(
      StoredSyncRunInvalidError,
    );
  });

  it('rejects a modified action snapshot', () => {
    const { run, runRow, actionRows } = rows();
    actionRows[0] = {
      ...actionRows[0]!,
      action_json: JSON.stringify({ changed: true }) as never,
    };

    expect(() => decodePreparedSyncRunRows(runRow, actionRows, run)).toThrow(
      StoredSyncRunInvalidError,
    );
  });

  it('rejects a non-pending action in a prepared run', () => {
    const { run, runRow, actionRows } = rows();
    actionRows[0] = { ...actionRows[0]!, status: 'succeeded' };

    expect(() => decodePreparedSyncRunRows(runRow, actionRows, run)).toThrow(
      StoredSyncRunInvalidError,
    );
  });

  it('rejects a run with a changed approval fingerprint', () => {
    const { run, runRow, actionRows } = rows();
    const modifiedRow = { ...runRow, plan_fingerprint: '0'.repeat(64) };

    expect(() =>
      decodePreparedSyncRunRows(modifiedRow, actionRows, run),
    ).toThrow(StoredSyncRunInvalidError);
  });
});

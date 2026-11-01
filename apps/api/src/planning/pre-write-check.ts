import type {
  ComparableField,
  ComparisonValue,
} from '../conflicts/field-comparison.js';
import {
  approvalMatchesPlan,
  type ChangePlanApproval,
} from './change-plan-approval.js';
import type {
  ChangePlan,
  DestinationReference,
  PlannedFieldUpdate,
} from './change-plan.js';

export type CurrentDestinationValue = {
  destination: DestinationReference;
  field: ComparableField;
  value: ComparisonValue;
};

export type BlockedPlannedUpdate = {
  update: PlannedFieldUpdate;
  code:
    | 'CURRENT_VALUE_MISSING'
    | 'CURRENT_VALUE_DUPLICATE'
    | 'DESTINATION_VALUE_CHANGED';
  currentValue: ComparisonValue | null;
  message: string;
};

export type PreWriteCheck = {
  planId: string;
  approvalId: string;
  checkedAt: string;
  status: 'ready' | 'partially-blocked' | 'blocked';
  readyUpdates: PlannedFieldUpdate[];
  blockedUpdates: BlockedPlannedUpdate[];
  summary: {
    plannedUpdates: number;
    readyUpdates: number;
    blockedUpdates: number;
  };
};

export class ApprovedPlanMismatchError extends Error {
  readonly code = 'APPROVED_PLAN_MISMATCH';

  constructor() {
    super('Godkendelsen matcher ikke længere ændringsplanen.');
    this.name = 'ApprovedPlanMismatchError';
  }
}

function destinationFieldKey(
  destination: DestinationReference,
  field: ComparableField,
): string {
  return [destination.productId, destination.variantId ?? 'product', field].join(
    ':',
  );
}

function canonicalize(value: ComparisonValue): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, nestedValue]) => [key, canonicalize(nestedValue)]),
    );
  }
  return value;
}

function valuesEqual(left: ComparisonValue, right: ComparisonValue): boolean {
  return JSON.stringify(canonicalize(left)) === JSON.stringify(canonicalize(right));
}

export function checkApprovedPlanBeforeWrite(input: {
  plan: ChangePlan;
  approval: ChangePlanApproval;
  currentValues: CurrentDestinationValue[];
  checkedAt: string;
}): PreWriteCheck {
  if (!approvalMatchesPlan(input.approval, input.plan)) {
    throw new ApprovedPlanMismatchError();
  }

  const currentValuesByKey = new Map<string, CurrentDestinationValue[]>();
  for (const current of input.currentValues) {
    const key = destinationFieldKey(current.destination, current.field);
    currentValuesByKey.set(key, [
      ...(currentValuesByKey.get(key) ?? []),
      current,
    ]);
  }

  const readyUpdates: PlannedFieldUpdate[] = [];
  const blockedUpdates: BlockedPlannedUpdate[] = [];

  for (const update of input.plan.updates) {
    const currentValues =
      currentValuesByKey.get(
        destinationFieldKey(update.destination, update.field),
      ) ?? [];

    if (currentValues.length === 0) {
      blockedUpdates.push({
        update: structuredClone(update),
        code: 'CURRENT_VALUE_MISSING',
        currentValue: null,
        message: 'Den aktuelle PrestaShop-værdi kunne ikke genlæses.',
      });
      continue;
    }
    if (currentValues.length > 1) {
      blockedUpdates.push({
        update: structuredClone(update),
        code: 'CURRENT_VALUE_DUPLICATE',
        currentValue: null,
        message: 'PrestaShop-kontrollen gav flere aktuelle værdier for feltet.',
      });
      continue;
    }

    const currentValue = currentValues[0]!.value;
    if (!valuesEqual(currentValue, update.expectedExistingValue)) {
      blockedUpdates.push({
        update: structuredClone(update),
        code: 'DESTINATION_VALUE_CHANGED',
        currentValue: structuredClone(currentValue),
        message:
          'PrestaShop-værdien er ændret efter planlægningen og skal vurderes igen.',
      });
      continue;
    }

    readyUpdates.push(structuredClone(update));
  }

  const status =
    blockedUpdates.length === 0
      ? 'ready'
      : readyUpdates.length === 0
        ? 'blocked'
        : 'partially-blocked';

  return {
    planId: input.plan.planId,
    approvalId: input.approval.approvalId,
    checkedAt: input.checkedAt,
    status,
    readyUpdates,
    blockedUpdates,
    summary: {
      plannedUpdates: input.plan.updates.length,
      readyUpdates: readyUpdates.length,
      blockedUpdates: blockedUpdates.length,
    },
  };
}

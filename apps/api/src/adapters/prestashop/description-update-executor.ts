import {
  approvalMatchesPlan,
  type ChangePlanApproval,
} from '../../planning/change-plan-approval.js';
import type {
  ChangePlan,
  PlannedFieldUpdate,
} from '../../planning/change-plan.js';
import { checkApprovedPlanBeforeWrite } from '../../planning/pre-write-check.js';
import type { PrestaShopConnection } from './client.js';
import { readCurrentPrestaShopValues } from './freshness.js';
import { requestPrestaShop } from './request.js';
import { requireVerifiedPrestaShopWriteVersion } from './version.js';

export type DescriptionUpdateExecutionResult =
  | {
      status: 'succeeded';
      update: PlannedFieldUpdate;
      previousValue: string;
      newValue: string;
      writePerformed: boolean;
    }
  | {
      status: 'blocked';
      update: PlannedFieldUpdate;
      code:
        | 'CURRENT_VALUE_MISSING'
        | 'CURRENT_VALUE_DUPLICATE'
        | 'DESTINATION_VALUE_CHANGED';
      message: string;
    };

export class DescriptionUpdateExecutionError extends Error {
  readonly code:
    | 'UNSUPPORTED_EXECUTION_PLAN'
    | 'APPROVAL_MISMATCH'
    | 'WRITE_VERIFICATION_FAILED';

  constructor(code: DescriptionUpdateExecutionError['code'], message: string) {
    super(message);
    this.name = 'DescriptionUpdateExecutionError';
    this.code = code;
  }
}

type SupportedDescriptionUpdate = PlannedFieldUpdate & {
  field: 'description';
  destination: PlannedFieldUpdate['destination'] & { variantId: null };
  expectedExistingValue: string;
  newValue: string;
};

function supportedUpdate(plan: ChangePlan): SupportedDescriptionUpdate {
  const update = plan.updates[0];
  if (
    plan.updates.length !== 1 ||
    plan.creations.length !== 0 ||
    !update ||
    update.field !== 'description' ||
    update.destination.variantId !== null ||
    typeof update.expectedExistingValue !== 'string' ||
    typeof update.newValue !== 'string'
  ) {
    throw new DescriptionUpdateExecutionError(
      'UNSUPPORTED_EXECUTION_PLAN',
      'Første udførelseslag understøtter kun én beskrivelsesændring på et standardprodukt.',
    );
  }
  return update as SupportedDescriptionUpdate;
}

function escapeCdata(value: string): string {
  return value.replaceAll(']]>', ']]]]><![CDATA[>');
}

export function buildProductDescriptionPatchXml(
  productId: number,
  languageId: number,
  description: string,
): string {
  return `<?xml version="1.0" encoding="UTF-8"?><prestashop xmlns:xlink="http://www.w3.org/1999/xlink"><product><id>${productId}</id><description><language id="${languageId}"><![CDATA[${escapeCdata(description)}]]></language></description></product></prestashop>`;
}

async function patchProductDescription(
  connection: PrestaShopConnection,
  update: PlannedFieldUpdate,
  description: string,
  fetchImplementation: typeof fetch,
): Promise<void> {
  const url = new URL(
    `/api/products/${update.destination.productId}`,
    connection.baseUrl,
  );
  await requestPrestaShop(
    connection,
    url,
    {
      method: 'PATCH',
      headers: {
        Accept: 'application/xml',
        'Content-Type': 'application/xml',
      },
      body: buildProductDescriptionPatchXml(
        update.destination.productId,
        connection.languageId,
        description,
      ),
    },
    fetchImplementation,
  );
}

export async function executeApprovedDescriptionUpdate(input: {
  connection: PrestaShopConnection;
  plan: ChangePlan;
  approval: ChangePlanApproval;
  checkedAt: string;
  fetchImplementation?: typeof fetch;
}): Promise<DescriptionUpdateExecutionResult> {
  const update = supportedUpdate(input.plan);
  if (!approvalMatchesPlan(input.approval, input.plan)) {
    throw new DescriptionUpdateExecutionError(
      'APPROVAL_MISMATCH',
      'Godkendelsen matcher ikke den plan, der forsøges udført.',
    );
  }
  const fetchImplementation = input.fetchImplementation ?? fetch;
  await requireVerifiedPrestaShopWriteVersion(
    input.connection,
    fetchImplementation,
  );
  const currentValues = await readCurrentPrestaShopValues(
    input.connection,
    [update],
    fetchImplementation,
  );
  if (currentValues[0]?.value === update.newValue) {
    return {
      status: 'succeeded',
      update: structuredClone(update),
      previousValue: update.expectedExistingValue,
      newValue: update.newValue,
      writePerformed: false,
    };
  }
  const preflight = checkApprovedPlanBeforeWrite({
    plan: input.plan,
    approval: input.approval,
    currentValues,
    checkedAt: input.checkedAt,
  });
  const blocked = preflight.blockedUpdates[0];
  if (blocked) {
    return {
      status: 'blocked',
      update: structuredClone(update),
      code: blocked.code,
      message: blocked.message,
    };
  }

  await patchProductDescription(
    input.connection,
    update,
    update.newValue,
    fetchImplementation,
  );
  const verifiedValues = await readCurrentPrestaShopValues(
    input.connection,
    [update],
    fetchImplementation,
  );
  if (verifiedValues[0]?.value !== update.newValue) {
    throw new DescriptionUpdateExecutionError(
      'WRITE_VERIFICATION_FAILED',
      'PrestaShop bekræftede ikke den planlagte beskrivelsesændring.',
    );
  }
  return {
    status: 'succeeded',
    update: structuredClone(update),
    previousValue: update.expectedExistingValue,
    newValue: update.newValue,
    writePerformed: true,
  };
}

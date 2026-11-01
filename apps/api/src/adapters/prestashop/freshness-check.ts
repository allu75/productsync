import { compareField } from '../../conflicts/field-comparison.js';
import { recordConflictDecision } from '../../conflicts/conflict-decision.js';
import { approveChangePlan } from '../../planning/change-plan-approval.js';
import { buildChangePlan, type PlannedFieldUpdate } from '../../planning/change-plan.js';
import { loadPrestaShopEnvironment } from './config.js';
import { listProductsPage } from './client.js';
import {
  checkApprovedPlanAgainstPrestaShop,
  readCurrentPrestaShopValues,
} from './freshness.js';
import { WRITE_SPIKE_REFERENCE } from './write-spike.js';

const environment = loadPrestaShopEnvironment();
const connection = {
  baseUrl: environment.PRESTASHOP_BASE_URL,
  apiKey: environment.PRESTASHOP_API_KEY,
  languageId: environment.PRESTASHOP_LANGUAGE_ID,
};
const products = await listProductsPage(connection, {
  reference: WRITE_SPIKE_REFERENCE,
  limit: 2,
});

if (products.items.length !== 1) {
  throw new Error(
    'Friskhedskontrollen kræver præcis ét dedikeret ProductSync-testprodukt.',
  );
}

const product = products.items[0]!;
const probeUpdate: PlannedFieldUpdate = {
  decisionId: 'freshness-live-decision',
  candidateKey: 'freshness-live-candidate',
  sourceVariantIndex: 0,
  destination: { productId: product.id, variantId: null },
  field: 'description',
  expectedExistingValue: null,
  newValue: null,
};
const initialValues = await readCurrentPrestaShopValues(connection, [probeUpdate]);
const existingDescription = initialValues[0]?.value;

if (typeof existingDescription !== 'string') {
  throw new Error('Testproduktets aktuelle beskrivelse kunne ikke læses.');
}

const proposedDescription = `${existingDescription}\n<!-- ProductSync read-only freshness probe -->`;
const comparison = compareField({
  field: 'description',
  existingValue: existingDescription,
  supplierValue: proposedDescription,
  matchAssurance: 'safe',
});
const destination = { productId: product.id, variantId: null };
const now = new Date().toISOString();
const decision = recordConflictDecision(
  comparison,
  { action: 'use-supplier', note: 'Read-only lokal friskhedskontrol.' },
  {
    decisionId: 'freshness-live-decision',
    importRunId: 'freshness-live-run',
    candidateKey: 'freshness-live-candidate',
    sourceVariantIndex: 0,
    destination,
    actorUserId: 'local-diagnostic',
    decidedAt: now,
  },
);
const plan = buildChangePlan({
  planId: 'freshness-live-plan',
  importRunId: 'freshness-live-run',
  createdAt: now,
  comparisons: [
    {
      candidateKey: 'freshness-live-candidate',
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
  { confirmed: true, note: 'Midlertidig read-only diagnose.' },
  {
    approvalId: 'freshness-live-approval',
    actorUserId: 'local-diagnostic',
    approvedAt: now,
  },
);
const result = await checkApprovedPlanAgainstPrestaShop({
  connection,
  plan,
  approval,
  checkedAt: new Date().toISOString(),
});

console.log(
  `Produkt ${product.id}: beskrivelsen blev genlæst, og friskhedskontrollen gav status "${result.status}" uden skrivning.`,
);

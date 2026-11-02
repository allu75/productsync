import { loadEnvironment } from '../config/env.js';
import { approveChangePlan } from '../planning/change-plan-approval.js';
import { buildChangePlan } from '../planning/change-plan.js';
import {
  ChangePlanPersistenceConflictError,
  findChangePlan,
  findChangePlanApproval,
  saveApprovedChangePlan,
  saveChangePlan,
} from './change-plan-repository.js';
import { createDatabase } from './database.js';

const database = createDatabase(loadEnvironment());
const suffix = `${Date.now()}`;
const planId = `repository-check-plan-${suffix}`;
const approvalId = `repository-check-approval-${suffix}`;
const plan = buildChangePlan({
  planId,
  importRunId: `repository-check-run-${suffix}`,
  createdAt: new Date().toISOString(),
  comparisons: [],
  decisions: [],
  creations: [],
});
const approval = approveChangePlan(
  plan,
  { confirmed: true, note: 'Midlertidig repository-integrationstest.' },
  {
    approvalId,
    actorUserId: 'local-repository-check',
    approvedAt: new Date().toISOString(),
  },
);

try {
  await saveApprovedChangePlan(database, plan, approval);
  await saveApprovedChangePlan(database, plan, approval);

  const [storedPlan, storedApproval] = await Promise.all([
    findChangePlan(database, planId),
    findChangePlanApproval(database, planId),
  ]);
  if (!storedPlan || !storedApproval) {
    throw new Error('Repositorykontrollen kunne ikke genindlæse sine poster.');
  }

  const changedPlan = structuredClone(plan);
  changedPlan.createdAt = new Date(Date.now() + 1_000).toISOString();
  try {
    await saveChangePlan(database, changedPlan);
    throw new Error('Repositoryet accepterede samme plan-id med andet indhold.');
  } catch (error) {
    if (!(error instanceof ChangePlanPersistenceConflictError)) throw error;
  }

  console.log(
    `Plan ${planId}: plan og godkendelse blev gemt, genindlæst og dubletkontrolleret transaktionelt.`,
  );
} finally {
  await database
    .deleteFrom('change_plan_approvals')
    .where('plan_id', '=', planId)
    .execute();
  await database.deleteFrom('change_plans').where('id', '=', planId).execute();
  await database.destroy();
}

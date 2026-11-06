<script setup lang="ts">
import { onMounted, ref } from 'vue';
import {
  listApprovedChangePlans,
  listSynchronizationHistory,
  executeSynchronization,
  prepareSynchronization,
  type ApprovedChangePlanSummary,
  type PreparedSynchronization,
  type ExecutedSynchronization,
  type SynchronizationHistoryItem,
} from './synchronization-client.js';

defineProps<{ role: 'admin' | 'operator' }>();

const plans = ref<ApprovedChangePlanSummary[]>([]);
const history = ref<SynchronizationHistoryItem[]>([]);
const loading = ref(true);
const error = ref('');
const confirmingPlanId = ref('');
const preparingPlanId = ref('');
const preparationError = ref('');
const preparedRuns = ref<Record<string, PreparedSynchronization>>({});
const executedRuns = ref<Record<string, ExecutedSynchronization>>({});
const confirmingExecutionRunId = ref('');
const executingRunId = ref('');
const executionError = ref('');
const requestIds = new Map<string, string>();

function preparedRun(planId: string) {
  return preparedRuns.value[planId];
}

function executedRun(planId: string) {
  const prepared = preparedRun(planId);
  return prepared ? executedRuns.value[prepared.runId] : undefined;
}

function formattedDate(value: string) {
  return new Intl.DateTimeFormat('da-DK', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

const statusLabels: Record<SynchronizationHistoryItem['status'], string> = {
  prepared: 'Forberedt',
  running: 'I gang',
  completed: 'Gennemført',
  'partially-failed': 'Delvist gennemført',
  failed: 'Fejlet',
};

async function loadPlans() {
  loading.value = true;
  error.value = '';
  try {
    [plans.value, history.value] = await Promise.all([
      listApprovedChangePlans(),
      listSynchronizationHistory(),
    ]);
  } catch {
    error.value = 'De godkendte ændringsplaner kunne ikke hentes. Prøv igen.';
  } finally {
    loading.value = false;
  }
}

onMounted(loadPlans);

async function confirmPreparation(planId: string) {
  preparingPlanId.value = planId;
  preparationError.value = '';
  let requestId = requestIds.get(planId);
  if (!requestId) {
    requestId = crypto.randomUUID();
    requestIds.set(planId, requestId);
  }
  try {
    const run = await prepareSynchronization(planId, requestId);
    preparedRuns.value = { ...preparedRuns.value, [planId]: run };
    confirmingPlanId.value = '';
  } catch {
    preparationError.value =
      'Kørslen kunne ikke forberedes. Ingen synkronisering blev startet.';
  } finally {
    preparingPlanId.value = '';
  }
}

async function confirmExecution(runId: string) {
  executingRunId.value = runId;
  executionError.value = '';
  try {
    const run = await executeSynchronization(runId);
    executedRuns.value = { ...executedRuns.value, [runId]: run };
    confirmingExecutionRunId.value = '';
  } catch {
    executionError.value =
      'Kørslen kunne ikke gennemføres. Se resultatet og prøv ikke igen, før årsagen er undersøgt.';
  } finally {
    executingRunId.value = '';
  }
}
</script>

<template>
  <main class="dashboard synchronizations-page">
    <header class="page-heading">
      <div>
        <p class="eyebrow">Sporbarhed</p>
        <h1>Synkroniseringer</h1>
        <p>Godkendte ændringsplaner og deres aktuelle status.</p>
      </div>
      <span class="count-badge">{{ plans.length }} planer</span>
    </header>

    <section v-if="loading" class="empty-state" aria-live="polite">
      <p>Henter godkendte planer…</p>
    </section>
    <section v-else-if="error" class="empty-state">
      <p class="error-message" role="alert">{{ error }}</p>
      <button class="secondary-button" type="button" @click="loadPlans">
        Prøv igen
      </button>
    </section>
    <section v-else-if="plans.length === 0" class="empty-state">
      <h2>Ingen godkendte planer endnu</h2>
      <p>
        En plan vises her, når den er gennemgået og godkendt i importflowet.
      </p>
    </section>
    <section v-else class="table-scroll" aria-label="Godkendte ændringsplaner">
      <table>
        <thead>
          <tr>
            <th>Godkendt</th>
            <th>Plan</th>
            <th>Feltændringer</th>
            <th>Nye produkter</th>
            <th>Status</th>
            <th>Bemærkning</th>
            <th>Handling</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="plan in plans" :key="plan.planId">
            <td>{{ formattedDate(plan.approvedAt) }}</td>
            <td>
              <code>{{ plan.planId }}</code>
            </td>
            <td>{{ plan.fieldChanges }}</td>
            <td>{{ plan.creations }}</td>
            <td><span class="status-badge active">Godkendt</span></td>
            <td>{{ plan.note || '—' }}</td>
            <td class="synchronization-action-cell">
              <div v-if="preparedRun(plan.planId)" class="prepared-run-note">
                <template v-if="executedRun(plan.planId)">
                  <span class="status-badge active">Kørsel afsluttet</span>
                  <small
                    >{{ executedRun(plan.planId)!.succeededActions }}
                    gennemført ·
                    {{
                      executedRun(plan.planId)!.blockedActions +
                      executedRun(plan.planId)!.failedActions
                    }}
                    ikke gennemført</small
                  >
                </template>
                <template v-else>
                  <span class="status-badge active">Kørsel forberedt</span>
                  <small
                    >{{
                      preparedRun(plan.planId)?.totalActions
                    }}
                    handlinger</small
                  >
                  <button
                    v-if="
                      role === 'admin' &&
                      confirmingExecutionRunId !==
                        preparedRun(plan.planId)?.runId
                    "
                    class="danger-button"
                    type="button"
                    @click="
                      confirmingExecutionRunId = preparedRun(
                        plan.planId,
                      )!.runId;
                      executionError = '';
                    "
                  >
                    Start synkronisering
                  </button>
                  <small v-else-if="role !== 'admin'">
                    Kun en administrator kan starte kørslen.
                  </small>
                  <div
                    v-else
                    class="execution-confirmation"
                    role="group"
                    aria-label="Bekræft synkronisering"
                  >
                    <strong>Start og skriv til PrestaShop?</strong>
                    <small>
                      Dette udfører de godkendte ændringer. Handlingen kan ændre
                      produktdata i PrestaShop.
                    </small>
                    <div class="confirmation-actions">
                      <button
                        class="secondary-button"
                        type="button"
                        @click="confirmingExecutionRunId = ''"
                      >
                        Annuller
                      </button>
                      <button
                        class="danger-button"
                        type="button"
                        :disabled="
                          executingRunId === preparedRun(plan.planId)?.runId
                        "
                        @click="
                          confirmExecution(preparedRun(plan.planId)!.runId)
                        "
                      >
                        {{
                          executingRunId === preparedRun(plan.planId)?.runId
                            ? 'Synkroniserer…'
                            : 'Ja, start synkronisering'
                        }}
                      </button>
                    </div>
                  </div>
                </template>
              </div>
              <button
                v-else-if="confirmingPlanId !== plan.planId"
                class="secondary-button"
                type="button"
                :disabled="plan.fieldChanges + plan.creations === 0"
                @click="
                  confirmingPlanId = plan.planId;
                  preparationError = '';
                "
              >
                {{
                  plan.fieldChanges + plan.creations === 0
                    ? 'Ingen handlinger'
                    : 'Forbered kørsel'
                }}
              </button>
              <div
                v-else
                class="prepare-confirmation"
                role="group"
                aria-label="Bekræft forberedelse"
              >
                <strong>Forbered denne kørsel?</strong>
                <small
                  >Den bliver kun lagt klar. Den startes ikke, og PrestaShop
                  ændres ikke.</small
                >
                <div class="confirmation-actions">
                  <button
                    class="secondary-button"
                    type="button"
                    @click="confirmingPlanId = ''"
                  >
                    Annuller
                  </button>
                  <button
                    class="primary-button"
                    type="button"
                    :disabled="preparingPlanId === plan.planId"
                    @click="confirmPreparation(plan.planId)"
                  >
                    {{
                      preparingPlanId === plan.planId
                        ? 'Forbereder…'
                        : 'Bekræft og forbered'
                    }}
                  </button>
                </div>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-if="preparationError" class="error-message" role="alert">
        {{ preparationError }}
      </p>
      <p v-if="executionError" class="error-message" role="alert">
        {{ executionError }}
      </p>
      <p class="safe-preview-note">
        En kørsel starter kun efter administratorens særskilte bekræftelse.
      </p>
    </section>

    <section class="synchronization-history" aria-labelledby="history-heading">
      <header class="section-heading">
        <div>
          <p class="eyebrow">Gemte resultater</p>
          <h2 id="history-heading">Din kørselshistorik</h2>
          <p>Viser hvem, hvad, hvornår og resultatet efter genindlæsning.</p>
        </div>
        <span class="count-badge">{{ history.length }} kørsler</span>
      </header>
      <div v-if="history.length === 0" class="empty-state compact">
        <p>Du har endnu ingen gemte synkroniseringskørsler.</p>
      </div>
      <div v-else class="table-scroll" aria-label="Personlig kørselshistorik">
        <table>
          <thead>
            <tr>
              <th>Tidspunkt</th>
              <th>Startet af</th>
              <th>Plan</th>
              <th>Status</th>
              <th>Resultat</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="run in history" :key="run.runId">
              <td>{{ formattedDate(run.completedAt || run.preparedAt) }}</td>
              <td>Dig</td>
              <td>
                <code>{{ run.planId }}</code>
              </td>
              <td>
                <span
                  class="status-badge"
                  :class="{ active: run.status === 'completed' }"
                >
                  {{ statusLabels[run.status] }}
                </span>
              </td>
              <td>
                {{ run.succeededActions }} af {{ run.totalActions }} gennemført
                <small v-if="run.blockedActions + run.failedActions > 0">
                  · {{ run.blockedActions + run.failedActions }} ikke gennemført
                </small>
              </td>
            </tr>
          </tbody>
        </table>
        <p class="safe-preview-note">
          Historikken er kun til læsning og starter ikke en ny synkronisering.
        </p>
      </div>
    </section>
  </main>
</template>

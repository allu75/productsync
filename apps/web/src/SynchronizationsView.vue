<script setup lang="ts">
import { onMounted, ref } from 'vue';
import {
  listApprovedChangePlans,
  listSynchronizationHistory,
  executeSynchronization,
  prepareSynchronization,
  prepareSynchronizationRetry,
  type ApprovedChangePlanSummary,
  type PreparedSynchronization,
  type ExecutedSynchronization,
  type SynchronizationHistoryItem,
} from './synchronization-client.js';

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
const confirmingRetryRunId = ref('');
const preparingRetryRunId = ref('');
const retryError = ref('');
const preparedRetries = ref<Record<string, PreparedSynchronization>>({});
const retryRequestIds = new Map<string, string>();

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

function canRetry(run: SynchronizationHistoryItem) {
  return (
    ['partially-failed', 'failed'].includes(run.status) &&
    run.blockedActions + run.failedActions > 0
  );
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
  const [planResult, historyResult] = await Promise.allSettled([
    listApprovedChangePlans(),
    listSynchronizationHistory(),
  ]);
  if (planResult.status === 'fulfilled') plans.value = planResult.value;
  if (historyResult.status === 'fulfilled') history.value = historyResult.value;
  if (planResult.status === 'rejected' && historyResult.status === 'rejected')
    error.value = 'Planer og kørselshistorik kunne ikke hentes. Prøv igen.';
  else if (planResult.status === 'rejected')
    error.value = 'De godkendte ændringsplaner kunne ikke hentes. Prøv igen.';
  else if (historyResult.status === 'rejected')
    error.value = 'Kørselshistorikken kunne ikke hentes. Prøv igen.';
  loading.value = false;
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

async function confirmRetry(sourceRunId: string) {
  preparingRetryRunId.value = sourceRunId;
  retryError.value = '';
  let requestId = retryRequestIds.get(sourceRunId);
  if (!requestId) {
    requestId = crypto.randomUUID();
    retryRequestIds.set(sourceRunId, requestId);
  }
  try {
    const retry = await prepareSynchronizationRetry(sourceRunId, requestId);
    preparedRetries.value = {
      ...preparedRetries.value,
      [sourceRunId]: retry,
    };
    confirmingRetryRunId.value = '';
  } catch {
    retryError.value =
      'Genforsøget kunne ikke forberedes. Ingen synkronisering blev startet.';
  } finally {
    preparingRetryRunId.value = '';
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
        Kun planens ejer kan starte kørslen efter en særskilt bekræftelse.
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
              <th>Handling</th>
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
              <td class="synchronization-action-cell">
                <div
                  v-if="preparedRetries[run.runId]"
                  class="prepared-run-note"
                >
                  <template
                    v-if="executedRuns[preparedRetries[run.runId]!.runId]"
                  >
                    <span class="status-badge active">Genforsøg afsluttet</span>
                    <small>
                      Kun de tidligere ikke-gennemførte handlinger blev
                      behandlet.
                    </small>
                  </template>
                  <template v-else>
                    <span class="status-badge active">Genforsøg forberedt</span>
                    <small>
                      {{ preparedRetries[run.runId]!.totalActions }} tidligere
                      ikke-gennemførte handlinger. Intet er startet endnu.
                    </small>
                    <button
                      v-if="
                        confirmingExecutionRunId !==
                        preparedRetries[run.runId]!.runId
                      "
                      class="danger-button"
                      type="button"
                      @click="
                        confirmingExecutionRunId =
                          preparedRetries[run.runId]!.runId;
                        executionError = '';
                      "
                    >
                      Start genforsøg
                    </button>
                    <div
                      v-else
                      class="execution-confirmation"
                      role="group"
                      aria-label="Bekræft start af genforsøg"
                    >
                      <strong>Start genforsøget?</strong>
                      <small>
                        Kun tidligere blokerede eller fejlede handlinger
                        udføres. Det kan ændre testdata i PrestaShop.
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
                            executingRunId === preparedRetries[run.runId]!.runId
                          "
                          @click="
                            confirmExecution(preparedRetries[run.runId]!.runId)
                          "
                        >
                          {{
                            executingRunId === preparedRetries[run.runId]!.runId
                              ? 'Genforsøger…'
                              : 'Ja, start genforsøg'
                          }}
                        </button>
                      </div>
                    </div>
                  </template>
                </div>
                <button
                  v-else-if="
                    canRetry(run) && confirmingRetryRunId !== run.runId
                  "
                  class="secondary-button"
                  type="button"
                  @click="
                    confirmingRetryRunId = run.runId;
                    retryError = '';
                  "
                >
                  Forbered sikkert genforsøg
                </button>
                <div
                  v-else-if="canRetry(run)"
                  class="prepare-confirmation"
                  role="group"
                  aria-label="Bekræft sikkert genforsøg"
                >
                  <strong>Forbered kun de ikke-gennemførte?</strong>
                  <small>
                    {{ run.succeededActions }} gennemførte handlinger gentages
                    ikke. Genforsøget startes ikke endnu.
                  </small>
                  <div class="confirmation-actions">
                    <button
                      class="secondary-button"
                      type="button"
                      @click="confirmingRetryRunId = ''"
                    >
                      Annuller
                    </button>
                    <button
                      class="primary-button"
                      type="button"
                      :disabled="preparingRetryRunId === run.runId"
                      @click="confirmRetry(run.runId)"
                    >
                      {{
                        preparingRetryRunId === run.runId
                          ? 'Forbereder…'
                          : 'Bekræft og forbered'
                      }}
                    </button>
                  </div>
                </div>
                <span v-else>Ingen handlinger</span>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-if="retryError" class="error-message" role="alert">
          {{ retryError }}
        </p>
        <p class="safe-preview-note">
          Et genforsøg oprettes som en ny kørsel og medtager kun tidligere
          blokerede eller fejlede handlinger. Forberedelse starter ikke
          synkroniseringen.
        </p>
      </div>
    </section>
  </main>
</template>

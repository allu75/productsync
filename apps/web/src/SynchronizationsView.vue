<script setup lang="ts">
import { onMounted, ref } from 'vue';
import {
  listApprovedChangePlans,
  prepareSynchronization,
  type ApprovedChangePlanSummary,
  type PreparedSynchronization,
} from './synchronization-client.js';

const plans = ref<ApprovedChangePlanSummary[]>([]);
const loading = ref(true);
const error = ref('');
const confirmingPlanId = ref('');
const preparingPlanId = ref('');
const preparationError = ref('');
const preparedRuns = ref<Record<string, PreparedSynchronization>>({});
const requestIds = new Map<string, string>();

function preparedRun(planId: string) {
  return preparedRuns.value[planId];
}

function formattedDate(value: string) {
  return new Intl.DateTimeFormat('da-DK', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

async function loadPlans() {
  loading.value = true;
  error.value = '';
  try {
    plans.value = await listApprovedChangePlans();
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
                <span class="status-badge active">Kørsel forberedt</span>
                <small
                  >{{
                    preparedRun(plan.planId)?.totalActions
                  }}
                  handlinger</small
                >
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
      <p class="safe-preview-note">
        Oversigten starter ikke en synkronisering og ændrer ikke PrestaShop.
      </p>
    </section>
  </main>
</template>

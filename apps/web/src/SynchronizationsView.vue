<script setup lang="ts">
import { onMounted, ref } from 'vue';
import {
  listApprovedChangePlans,
  type ApprovedChangePlanSummary,
} from './synchronization-client.js';

const plans = ref<ApprovedChangePlanSummary[]>([]);
const loading = ref(true);
const error = ref('');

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
          </tr>
        </tbody>
      </table>
      <p class="safe-preview-note">
        Oversigten starter ikke en synkronisering og ændrer ikke PrestaShop.
      </p>
    </section>
  </main>
</template>

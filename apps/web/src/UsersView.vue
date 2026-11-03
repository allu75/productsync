<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { listUsers, type ManagedUser } from './users-client.js';

const users = ref<ManagedUser[]>([]);
const loading = ref(true);
const error = ref('');

function roleLabel(role: ManagedUser['role']) {
  return role === 'admin' ? 'Administrator' : 'Medarbejder';
}

function formattedDate(value: string) {
  return new Intl.DateTimeFormat('da-DK', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

async function loadUsers() {
  loading.value = true;
  error.value = '';
  try {
    users.value = await listUsers();
  } catch {
    error.value = 'Brugerne kunne ikke hentes. Prøv igen.';
  } finally {
    loading.value = false;
  }
}

onMounted(loadUsers);
</script>

<template>
  <main class="dashboard users-page">
    <header class="page-heading">
      <div>
        <p class="eyebrow">
          Administration
        </p>
        <h1>Brugere</h1>
        <p>Personlige konti og deres aktuelle adgang til ProductSync.</p>
      </div>
      <span class="count-badge">{{ users.length }} konti</span>
    </header>

    <section
      class="users-card"
      aria-live="polite"
    >
      <p
        v-if="loading"
        class="empty-state"
      >
        Henter brugere…
      </p>
      <div
        v-else-if="error"
        class="empty-state"
      >
        <p
          class="error-message"
          role="alert"
        >
          {{ error }}
        </p>
        <button
          class="secondary-button"
          type="button"
          @click="loadUsers"
        >
          Prøv igen
        </button>
      </div>
      <p
        v-else-if="users.length === 0"
        class="empty-state"
      >
        Der er endnu ingen brugere.
      </p>
      <div
        v-else
        class="table-scroll"
      >
        <table>
          <thead>
            <tr>
              <th scope="col">
                Bruger
              </th>
              <th scope="col">
                Rolle
              </th>
              <th scope="col">
                Status
              </th>
              <th scope="col">
                Oprettet
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="managedUser in users"
              :key="managedUser.userId"
            >
              <td>
                <strong>{{ managedUser.email }}</strong>
                <span class="muted-id">{{ managedUser.userId }}</span>
              </td>
              <td>{{ roleLabel(managedUser.role) }}</td>
              <td>
                <span
                  class="status-badge"
                  :class="managedUser.active ? 'is-active' : 'is-inactive'"
                >
                  {{ managedUser.active ? 'Aktiv' : 'Deaktiveret' }}
                </span>
              </td>
              <td>{{ formattedDate(managedUser.createdAt) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </main>
</template>

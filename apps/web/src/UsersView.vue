<script setup lang="ts">
import { onMounted, ref } from 'vue';
import {
  createUser,
  listUsers,
  UsersRequestError,
  type ManagedUser,
} from './users-client.js';

const users = ref<ManagedUser[]>([]);
const loading = ref(true);
const error = ref('');
const showCreateForm = ref(false);
const createEmail = ref('');
const createRole = ref<'admin' | 'operator'>('operator');
const createPassword = ref('');
const confirmPassword = ref('');
const creating = ref(false);
const createError = ref('');
const successMessage = ref('');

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

function closeCreateForm() {
  showCreateForm.value = false;
  createPassword.value = '';
  confirmPassword.value = '';
  createError.value = '';
}

async function submitCreateUser() {
  createError.value = '';
  successMessage.value = '';
  if (createPassword.value !== confirmPassword.value) {
    createError.value = 'Adgangskoderne er ikke ens.';
    return;
  }
  creating.value = true;
  try {
    const created = await createUser({
      email: createEmail.value,
      password: createPassword.value,
      role: createRole.value,
    });
    createPassword.value = '';
    confirmPassword.value = '';
    createEmail.value = '';
    createRole.value = 'operator';
    showCreateForm.value = false;
    await loadUsers();
    successMessage.value = `${created.email} blev oprettet.`;
  } catch (caught) {
    createPassword.value = '';
    confirmPassword.value = '';
    createError.value =
      caught instanceof UsersRequestError &&
      caught.code === 'USER_ALREADY_EXISTS'
        ? 'Der findes allerede en konto med denne e-mail.'
        : caught instanceof UsersRequestError && caught.code === 'INVALID_INPUT'
          ? 'Kontrollér e-mailen og brug mindst 12 tegn i adgangskoden.'
          : 'Brugeren kunne ikke oprettes. Prøv igen.';
  } finally {
    creating.value = false;
  }
}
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
      <div class="page-actions">
        <span class="count-badge">{{ users.length }} konti</span>
        <button
          class="primary-button compact"
          type="button"
          @click="showCreateForm = !showCreateForm"
        >
          {{ showCreateForm ? 'Luk formular' : 'Opret bruger' }}
        </button>
      </div>
    </header>

    <form
      v-if="showCreateForm"
      class="create-user-card"
      @submit.prevent="submitCreateUser"
    >
      <div class="form-heading">
        <div>
          <p class="eyebrow">
            Ny personlig konto
          </p>
          <h2>Opret bruger</h2>
        </div>
        <button
          class="text-button"
          type="button"
          @click="closeCreateForm"
        >
          Annuller
        </button>
      </div>
      <div class="form-grid">
        <label>
          E-mail
          <input
            v-model.trim="createEmail"
            name="new-user-email"
            type="email"
            autocomplete="off"
            required
          >
        </label>
        <label>
          Rolle
          <select
            v-model="createRole"
            name="new-user-role"
          >
            <option value="operator">Medarbejder</option>
            <option value="admin">Administrator</option>
          </select>
        </label>
        <label>
          Adgangskode
          <input
            v-model="createPassword"
            name="new-user-password"
            type="password"
            autocomplete="new-password"
            minlength="12"
            maxlength="128"
            required
          >
        </label>
        <label>
          Gentag adgangskode
          <input
            v-model="confirmPassword"
            name="confirm-user-password"
            type="password"
            autocomplete="new-password"
            minlength="12"
            maxlength="128"
            required
          >
        </label>
      </div>
      <p class="form-help">
        Adgangskoden skal indeholde mindst 12 tegn.
      </p>
      <p
        v-if="createError"
        class="error-message"
        role="alert"
      >
        {{ createError }}
      </p>
      <div class="form-submit">
        <button
          class="primary-button"
          type="submit"
          :disabled="creating"
        >
          {{ creating ? 'Opretter…' : 'Opret konto' }}
        </button>
      </div>
    </form>

    <p
      v-if="successMessage"
      class="success-message"
      role="status"
    >
      {{ successMessage }}
    </p>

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

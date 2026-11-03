<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  AuthenticationError,
  getCurrentSession,
  login,
  logout,
  type SessionUser,
} from './auth-client.js';
import UsersView from './UsersView.vue';
import ImportView from './ImportView.vue';

const user = ref<SessionUser | null>(null);
const email = ref('');
const password = ref('');
const loadingSession = ref(true);
const submitting = ref(false);
const loginError = ref('');
const shellError = ref('');
const currentPage = ref<'overview' | 'import' | 'users'>('overview');

const roleLabel = computed(() =>
  user.value?.role === 'admin' ? 'Administrator' : 'Medarbejder',
);

onMounted(async () => {
  try {
    user.value = await getCurrentSession();
  } catch {
    loginError.value = 'Forbindelsen til ProductSync kunne ikke oprettes.';
  } finally {
    loadingSession.value = false;
  }
});

async function submitLogin() {
  loginError.value = '';
  submitting.value = true;
  try {
    user.value = await login(email.value, password.value);
    password.value = '';
  } catch (error) {
    loginError.value =
      error instanceof AuthenticationError &&
      error.code === 'INVALID_CREDENTIALS'
        ? 'E-mail eller adgangskode er forkert.'
        : 'Login kunne ikke gennemføres. Prøv igen.';
  } finally {
    submitting.value = false;
  }
}

async function submitLogout() {
  shellError.value = '';
  try {
    await logout();
    user.value = null;
    email.value = '';
    currentPage.value = 'overview';
  } catch {
    shellError.value = 'Logout kunne ikke gennemføres. Prøv igen.';
  }
}
</script>

<template>
  <div
    v-if="loadingSession"
    class="loading-screen"
    aria-live="polite"
  >
    <div
      class="brand-mark"
      aria-hidden="true"
    >
      PS
    </div>
    <p>ProductSync indlæses…</p>
  </div>

  <main
    v-else-if="!user"
    class="login-page"
  >
    <section
      class="login-intro"
      aria-labelledby="product-name"
    >
      <div
        class="brand-mark"
        aria-hidden="true"
      >
        PS
      </div>
      <p class="eyebrow">
        Kontrolleret produktintegration
      </p>
      <h1 id="product-name">
        ProductSync
      </h1>
      <p class="intro-text">
        Saml leverandørdata, gennemgå konflikter og synkronisér godkendte
        ændringer med PrestaShop.
      </p>
      <ul class="benefit-list">
        <li>Beskyttelse af eksisterende produktdata</li>
        <li>Tydelig forhåndsvisning før ændringer</li>
        <li>Sporbare beslutninger og resultater</li>
      </ul>
    </section>

    <section
      class="login-panel"
      aria-labelledby="login-heading"
    >
      <form
        class="login-card"
        @submit.prevent="submitLogin"
      >
        <div>
          <p class="eyebrow">
            Administrationsportal
          </p>
          <h2 id="login-heading">
            Log ind
          </h2>
          <p class="form-help">
            Brug din personlige ProductSync-konto.
          </p>
        </div>

        <label>
          E-mail
          <input
            v-model.trim="email"
            autocomplete="username"
            inputmode="email"
            name="email"
            type="email"
            required
          >
        </label>

        <label>
          Adgangskode
          <input
            v-model="password"
            autocomplete="current-password"
            name="password"
            type="password"
            required
          >
        </label>

        <p
          v-if="loginError"
          class="error-message"
          role="alert"
        >
          {{ loginError }}
        </p>

        <button
          class="primary-button"
          type="submit"
          :disabled="submitting"
        >
          {{ submitting ? 'Logger ind…' : 'Log ind' }}
        </button>
      </form>
    </section>
  </main>

  <div
    v-else
    class="app-shell"
  >
    <aside class="sidebar">
      <div class="brand-lockup">
        <div
          class="brand-mark small"
          aria-hidden="true"
        >
          PS
        </div>
        <span>ProductSync</span>
      </div>
      <nav aria-label="Primær navigation">
        <button
          type="button"
          :class="{ active: currentPage === 'overview' }"
          :aria-current="currentPage === 'overview' ? 'page' : undefined"
          @click="currentPage = 'overview'"
        >
          Oversigt
        </button>
        <button
          type="button"
          :class="{ active: currentPage === 'import' }"
          :aria-current="currentPage === 'import' ? 'page' : undefined"
          @click="currentPage = 'import'"
        >
          Import
        </button>
        <span>Match og konflikter</span>
        <span>Synkroniseringer</span>
        <button
          v-if="user.role === 'admin'"
          type="button"
          :class="{ active: currentPage === 'users' }"
          :aria-current="currentPage === 'users' ? 'page' : undefined"
          @click="currentPage = 'users'"
        >
          Brugere
        </button>
      </nav>
    </aside>

    <div class="shell-content">
      <header class="topbar">
        <div>
          <p class="eyebrow">
            Administrationsportal
          </p>
          <p class="account-email">
            {{ user.email }}
          </p>
        </div>
        <div class="account-actions">
          <span class="role-badge">{{ roleLabel }}</span>
          <button
            class="text-button"
            type="button"
            @click="submitLogout"
          >
            Log ud
          </button>
        </div>
      </header>

      <UsersView
        v-if="currentPage === 'users' && user.role === 'admin'"
        :current-user-id="user.userId"
      />

      <ImportView v-else-if="currentPage === 'import'" />

      <main
        v-else
        id="overview"
        class="dashboard"
      >
        <p
          v-if="shellError"
          class="error-message"
          role="alert"
        >
          {{ shellError }}
        </p>
        <section class="welcome-card">
          <p class="eyebrow">
            Sikker session aktiv
          </p>
          <h1>Velkommen til ProductSync</h1>
          <p>
            Login og adgangskontrol virker. De næste arbejdsgange til import,
            datakonflikter og synkronisering tilføjes trinvis herfra.
          </p>
        </section>

        <section
          class="status-grid"
          aria-label="Systemstatus"
        >
          <article>
            <span
              class="status-dot success"
              aria-hidden="true"
            />
            <div>
              <h2>Personlig session</h2>
              <p>Din identitet er valideret af serveren.</p>
            </div>
          </article>
          <article>
            <span
              class="status-dot neutral"
              aria-hidden="true"
            />
            <div>
              <h2>Arbejdsgange</h2>
              <p>Brugerfladerne kobles på ét sikkert trin ad gangen.</p>
            </div>
          </article>
        </section>
      </main>
    </div>
  </div>
</template>

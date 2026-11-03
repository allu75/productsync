<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  ImportPreviewError,
  requestImportPreview,
  type ImportPreview,
} from './import-client.js';

const MAX_FILE_SIZE = 1_000_000;
const selectedFile = ref<File | null>(null);
const format = ref<'csv' | 'xml'>('csv');
const delimiter = ref<'comma' | 'semicolon'>('semicolon');
const recordPath = ref('catalog.product');
const loading = ref(false);
const errorMessage = ref('');
const preview = ref<ImportPreview | null>(null);

const fileDescription = computed(() => {
  if (!selectedFile.value) return 'Ingen fil valgt';
  return `${selectedFile.value.name} · ${Math.ceil(selectedFile.value.size / 1024)} KB`;
});

function selectFile(event: Event) {
  const input = event.target as HTMLInputElement;
  selectedFile.value = input.files?.[0] ?? null;
  preview.value = null;
  errorMessage.value = '';
  const extension = selectedFile.value?.name.split('.').pop()?.toLowerCase();
  if (extension === 'xml') format.value = 'xml';
  if (extension === 'csv') format.value = 'csv';
}

function locationLabel(record: ImportPreview['records'][number]) {
  return record.location.kind === 'csv-row'
    ? `Række ${record.location.rowNumber}`
    : `Element ${record.location.occurrence}`;
}

async function createPreview() {
  errorMessage.value = '';
  preview.value = null;
  if (!selectedFile.value) {
    errorMessage.value = 'Vælg en CSV- eller XML-fil først.';
    return;
  }
  if (selectedFile.value.size > MAX_FILE_SIZE) {
    errorMessage.value = 'Filen må højst fylde 1 MB i denne version.';
    return;
  }

  loading.value = true;
  try {
    preview.value = await requestImportPreview({
      sourceName: selectedFile.value.name,
      format: format.value,
      content: await selectedFile.value.text(),
      ...(format.value === 'csv'
        ? { delimiter: delimiter.value }
        : { recordPath: recordPath.value }),
    });
  } catch (error) {
    errorMessage.value =
      error instanceof ImportPreviewError && error.detail
        ? error.detail
        : 'Filen kunne ikke forhåndsvises. Kontrollér formatet og prøv igen.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <main class="dashboard import-page">
    <header class="page-heading">
      <div>
        <p class="eyebrow">
          Leverandørdata
        </p>
        <h1>Importér fil</h1>
        <p>Kontrollér filens indhold, før du går videre til felttilknytning.</p>
      </div>
      <span class="safety-badge">Kun forhåndsvisning</span>
    </header>

    <section
      class="import-card"
      aria-labelledby="source-heading"
    >
      <div class="form-heading">
        <div>
          <p class="eyebrow">
            Trin 1
          </p>
          <h2 id="source-heading">
            Vælg leverandørfil
          </h2>
        </div>
      </div>

      <label class="file-picker">
        <span>CSV- eller XML-fil</span>
        <input
          type="file"
          accept=".csv,.xml,text/csv,application/xml,text/xml"
          @change="selectFile"
        >
        <small>{{ fileDescription }}</small>
      </label>

      <div class="form-grid">
        <label>
          Filtype
          <select v-model="format">
            <option value="csv">CSV</option>
            <option value="xml">XML</option>
          </select>
        </label>
        <label v-if="format === 'csv'">
          Kolonner adskilles med
          <select v-model="delimiter">
            <option value="semicolon">Semikolon (;)</option>
            <option value="comma">Komma (,)</option>
          </select>
        </label>
        <label v-else>
          Hvor findes hver produktpost?
          <input
            v-model.trim="recordPath"
            placeholder="f.eks. catalog.product"
          >
          <small>Angiv elementerne fra roden adskilt med punktum.</small>
        </label>
      </div>

      <p
        v-if="errorMessage"
        class="error-message"
        role="alert"
      >
        {{ errorMessage }}
      </p>
      <div class="form-submit">
        <button
          class="primary-button"
          type="button"
          :disabled="loading"
          @click="createPreview"
        >
          {{ loading ? 'Kontrollerer fil…' : 'Vis filens indhold' }}
        </button>
      </div>
    </section>

    <section
      v-if="preview"
      class="preview-card"
      aria-labelledby="preview-heading"
    >
      <div class="preview-summary">
        <div>
          <p class="eyebrow">
            Sikker forhåndsvisning
          </p>
          <h2 id="preview-heading">
            {{ preview.sourceName }}
          </h2>
          <p>{{ preview.recordCount }} poster · {{ preview.discoveredFields.length }} fundne felter</p>
        </div>
        <span class="status-badge is-active">Filen kan læses</span>
      </div>

      <div
        class="field-list"
        aria-label="Fundne felter"
      >
        <span
          v-for="field in preview.discoveredFields"
          :key="field"
        >{{ field }}</span>
      </div>

      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Placering</th>
              <th
                v-for="field in preview.discoveredFields"
                :key="field"
              >
                {{ field }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="record in preview.records"
              :key="record.recordIndex"
            >
              <td><strong>{{ locationLabel(record) }}</strong></td>
              <td
                v-for="field in preview.discoveredFields"
                :key="field"
              >
                {{ record.values[field] ?? '—' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p
        v-if="preview.truncated"
        class="preview-note"
      >
        Kun de første fem poster vises.
      </p>
      <p class="preview-note">
        Der er ikke gemt data eller foretaget ændringer i PrestaShop.
      </p>
    </section>
  </main>
</template>

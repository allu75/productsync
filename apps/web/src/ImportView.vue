<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  ImportPreviewError,
  requestConflictPreview,
  requestImportPreview,
  requestMappingPreview,
  type ConflictPreview,
  type ImportPreview,
  type MappingChoice,
  type MatchDestinationPreview,
  type MappingPreview,
  type StockStatus,
  type VariantMatchPreview,
} from './import-client.js';
import {
  createSupplierMappingProfile,
  listSupplierMappingProfiles,
  SupplierMappingProfileRequestError,
  type StoredSupplierMappingProfile,
} from './supplier-mapping-profile-client.js';
import {
  ManualMatchDecisionRequestError,
  saveManualMatchDecision,
  type ManualMatchCommand,
} from './manual-match-decision-client.js';
import {
  ConflictDecisionRequestError,
  saveConflictDecision,
} from './conflict-decision-client.js';
import {
  ChangePlanPreviewRequestError,
  approveChangePlan,
  requestChangePlanPreview,
  type ChangePlanApproval,
  type ChangePlanPreview,
} from './change-plan-preview-client.js';

const emit = defineEmits<{
  (event: 'open-synchronizations'): void;
}>();

const MAX_FILE_SIZE = 1_000_000;
const selectedFile = ref<File | null>(null);
const format = ref<'csv' | 'xml'>('csv');
const delimiter = ref<'comma' | 'semicolon'>('semicolon');
const recordPath = ref('catalog.product');
const loading = ref(false);
const errorMessage = ref('');
const preview = ref<ImportPreview | null>(null);
const mappingSelections = ref<Record<string, MappingChoice | ''>>({});
const mappingPreview = ref<MappingPreview | null>(null);
const mappingLoading = ref(false);
const mappingError = ref('');
const mappingDetailsOpen = ref(false);
const stockStatusSelections = ref<
  Record<string, Record<string, StockStatus | ''>>
>({});
const profileName = ref('');
const profileSaving = ref(false);
const profileError = ref('');
const savedProfile = ref<StoredSupplierMappingProfile | null>(null);
const availableProfiles = ref<StoredSupplierMappingProfile[]>([]);
const selectedProfileId = ref('');
const profilesLoading = ref(false);
const profilesError = ref('');
const profileApplicationMessage = ref('');
const matchFilter = ref<'all' | 'safe' | 'review' | 'unmatched'>('all');
const temporaryMatchChoices = ref<Record<string, string>>({});
const importRunId = ref('');
const matchDecisionIds = ref<Record<string, string>>({});
const savedMatchChoices = ref<Record<string, string>>({});
const matchChoicesSaving = ref(false);
const matchChoicesError = ref('');
const conflictPreview = ref<ConflictPreview | null>(null);
const conflictLoading = ref(false);
const conflictError = ref('');
const temporaryConflictChoices = ref<
  Record<string, 'keep-existing' | 'use-supplier'>
>({});
const conflictDecisionIds = ref<Record<string, string>>({});
const savedConflictChoices = ref<
  Record<string, 'keep-existing' | 'use-supplier'>
>({});
const conflictChoicesSaving = ref(false);
const conflictChoicesError = ref('');
const conflictSearch = ref('');
const conflictFilter = ref<'all' | 'review' | 'unsaved' | 'blocked'>('all');
const changePlanPreview = ref<ChangePlanPreview | null>(null);
const excludedNewVariantCount = ref(0);
const changePlanLoading = ref(false);
const changePlanError = ref('');
const approvalBasisFingerprint = ref('');
const approvalConfirmed = ref(false);
const approvalNote = ref('');
const approvalId = ref('');
const planApproval = ref<ChangePlanApproval | null>(null);
const approvalSaving = ref(false);
const approvalError = ref('');
const activePhase = ref<1 | 2 | 3 | 4>(1);
const phaseOptions = [
  { number: 1 as const, label: 'Vælg fil' },
  { number: 2 as const, label: 'Forstå data' },
  { number: 3 as const, label: 'Sammenlign' },
  { number: 4 as const, label: 'Godkend' },
];

const targetOptions: Array<{ value: MappingChoice; label: string }> = [
  { value: 'group.externalGroupReference', label: 'Produktgruppens reference' },
  { value: 'group.name', label: 'Produktnavn' },
  { value: 'variant.supplierSku', label: 'Variantens SKU / varenummer' },
  { value: 'variant.ean', label: 'Variantens EAN' },
  { value: 'variant.name', label: 'Variantnavn' },
  { value: 'variant.purchasePriceDkk', label: 'Indkøbspris i DKK' },
  { value: 'variant.weightGrams', label: 'Vægt i gram' },
  { value: 'variant.attributeColour', label: 'Variantens farve' },
  { value: 'variant.attributeSize', label: 'Variantens størrelse' },
  { value: 'variant.supplierStockStatus', label: 'Leverandørens lagerstatus' },
];

const stockStatusOptions: Array<{ value: StockStatus; label: string }> = [
  { value: 'available', label: 'På lager' },
  { value: 'limited', label: 'Begrænset lager' },
  { value: 'unavailable', label: 'Ikke på lager' },
  { value: 'unknown', label: 'Ukendt' },
];

const fileDescription = computed(() => {
  if (!selectedFile.value) return 'Ingen fil valgt';
  return `${selectedFile.value.name} · ${Math.ceil(selectedFile.value.size / 1024)} KB`;
});

const mappedFieldCount = computed(() =>
  preview.value
    ? preview.value.discoveredFields.filter((field) =>
        Boolean(mappingSelections.value[field]),
      ).length
    : 0,
);

const ignoredFieldCount = computed(
  () => (preview.value?.discoveredFields.length ?? 0) - mappedFieldCount.value,
);

function selectFile(event: Event) {
  const input = event.target as HTMLInputElement;
  selectedFile.value = input.files?.[0] ?? null;
  preview.value = null;
  mappingPreview.value = null;
  errorMessage.value = '';
  profileName.value = '';
  profileError.value = '';
  savedProfile.value = null;
  profileApplicationMessage.value = '';
  activePhase.value = 1;
  mappingDetailsOpen.value = false;
  const extension = selectedFile.value?.name.split('.').pop()?.toLowerCase();
  if (extension === 'xml') format.value = 'xml';
  if (extension === 'csv') format.value = 'csv';
}

function toggleMappingDetails(event: Event) {
  mappingDetailsOpen.value = (event.currentTarget as HTMLDetailsElement).open;
}

function applySuggestedMappings() {
  if (!preview.value) return;
  mappingSelections.value = Object.fromEntries(
    preview.value.discoveredFields.map((field) => [
      field,
      suggestedTarget(field),
    ]),
  );
  stockStatusSelections.value = Object.fromEntries(
    preview.value.discoveredFields.map((field) => [
      field,
      Object.fromEntries(
        distinctSourceValues(field).map((value) => [
          value,
          suggestedStockStatus(value),
        ]),
      ),
    ]),
  );
  profileApplicationMessage.value = '';
  invalidateConnectionPreview();
}

function invalidateConnectionPreview() {
  mappingPreview.value = null;
  mappingError.value = '';
  profileError.value = '';
  savedProfile.value = null;
  temporaryMatchChoices.value = {};
  importRunId.value = '';
  matchDecisionIds.value = {};
  savedMatchChoices.value = {};
  matchChoicesError.value = '';
  matchFilter.value = 'all';
  conflictPreview.value = null;
  conflictError.value = '';
  temporaryConflictChoices.value = {};
  conflictDecisionIds.value = {};
  changePlanPreview.value = null;
  changePlanError.value = '';
  approvalBasisFingerprint.value = '';
  approvalConfirmed.value = false;
  approvalNote.value = '';
  approvalId.value = '';
  planApproval.value = null;
  approvalError.value = '';
  excludedNewVariantCount.value = 0;
  savedConflictChoices.value = {};
  conflictChoicesError.value = '';
  conflictSearch.value = '';
  conflictFilter.value = 'all';
}

function locationLabel(record: ImportPreview['records'][number]) {
  return record.location.kind === 'csv-row'
    ? `Række ${record.location.rowNumber}`
    : `Element ${record.location.occurrence}`;
}

function suggestedTarget(field: string): MappingChoice | '' {
  const normalized = field.toLowerCase();
  if (normalized.includes('parent') || normalized.includes('group'))
    return 'group.externalGroupReference';
  if (normalized.includes('barcode') || normalized === 'ean')
    return 'variant.ean';
  if (normalized.includes('item') || normalized.includes('sku'))
    return 'variant.supplierSku';
  if (normalized.includes('title') || normalized.includes('name'))
    return 'variant.name';
  if (normalized.includes('cost') || normalized.includes('purchase'))
    return 'variant.purchasePriceDkk';
  if (normalized.includes('weight')) return 'variant.weightGrams';
  if (normalized.includes('colour') || normalized.includes('color'))
    return 'variant.attributeColour';
  if (normalized === 'size' || normalized.includes('størrelse'))
    return 'variant.attributeSize';
  if (normalized.includes('stock') || normalized.includes('lager'))
    return 'variant.supplierStockStatus';
  return '';
}

function distinctSourceValues(field: string): string[] {
  if (!preview.value) return [];
  if (preview.value.distinctValues[field]) {
    return preview.value.distinctValues[field];
  }
  return [
    ...new Set(
      preview.value.records
        .map((record) => record.values[field]?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  ];
}

function suggestedStockStatus(value: string): StockStatus | '' {
  switch (value.toLocaleLowerCase('en-US')) {
    case 'available':
      return 'available';
    case 'limited':
      return 'limited';
    case 'unavailable':
      return 'unavailable';
    default:
      return '';
  }
}

function stockStatusLabel(status: StockStatus | undefined) {
  return (
    stockStatusOptions.find((option) => option.value === status)?.label ??
    'Ikke oplyst'
  );
}

function attributeLabel(
  attributes: Array<{ name: string; value: string; unit: string | null }>,
) {
  return attributes.length === 0
    ? '—'
    : attributes
        .map(
          (attribute) =>
            `${attribute.name}: ${attribute.value}${attribute.unit ? ` ${attribute.unit}` : ''}`,
        )
        .join(' · ');
}

function variantMatch(
  candidateKey: string,
  sourceVariantIndex: number,
): VariantMatchPreview | undefined {
  const matching = mappingPreview.value?.matchingPreview;
  if (!matching || matching.status !== 'ready') return undefined;
  return matching.variants.find(
    (match) =>
      match.candidateKey === candidateKey &&
      match.sourceVariantIndex === sourceVariantIndex,
  );
}

function matchStatusLabel(match: VariantMatchPreview) {
  if (match.status === 'safe-ean') return 'Sikkert match via EAN';
  if (match.status === 'safe-sku') return 'Sikkert match via SKU';
  if (match.status === 'ambiguous') return 'Kræver manuel vurdering';
  return 'Intet match';
}

function matchDestinationLabel(match: VariantMatchPreview | undefined) {
  if (!match) return 'Afventer';
  if (!match.destination) {
    return match.candidates.length > 0
      ? `${match.candidates.length} mulige produkter`
      : 'Ingen automatisk destination';
  }
  const product =
    match.destination.productName ?? `Produkt ${match.destination.productId}`;
  return match.destination.variantLabel
    ? `${product} · ${match.destination.variantLabel}`
    : product;
}

function matchChoiceKey(candidateKey: string, sourceVariantIndex: number) {
  return `${candidateKey}:${sourceVariantIndex}`;
}

function isSafeMatch(match: VariantMatchPreview | undefined) {
  return match?.status === 'safe-ean' || match?.status === 'safe-sku';
}

function matchVisible(match: VariantMatchPreview | undefined) {
  if (matchFilter.value === 'all') return true;
  if (matchFilter.value === 'safe') return isSafeMatch(match);
  if (matchFilter.value === 'review') return match?.status === 'ambiguous';
  return match?.status === 'unmatched';
}

function destinationOptionLabel(destination: {
  productId: number;
  variantId: number | null;
  productName: string;
  variantLabel: string | null;
  sku: string | null;
}) {
  const parts = [destination.productName];
  if (destination.variantLabel) parts.push(destination.variantLabel);
  if (destination.sku) parts.push(`SKU ${destination.sku}`);
  return parts.join(' · ');
}

function matchCandidateDestinations(match: VariantMatchPreview | undefined) {
  if (!match || !mappingPreview.value?.matchingPreview) return [];
  const matching = mappingPreview.value.matchingPreview;
  if (matching.status !== 'ready') return [];
  const candidateKeys = new Set(
    match.candidates.map(
      (candidate) => `${candidate.productId}:${candidate.variantId ?? 0}`,
    ),
  );
  return matching.destinations.filter((destination) =>
    candidateKeys.has(`${destination.productId}:${destination.variantId ?? 0}`),
  );
}

function otherMatchDestinations(match: VariantMatchPreview | undefined) {
  if (!mappingPreview.value?.matchingPreview) return [];
  const matching = mappingPreview.value.matchingPreview;
  if (matching.status !== 'ready') return [];
  const candidateKeys = new Set(
    (match?.candidates ?? []).map(
      (candidate) => `${candidate.productId}:${candidate.variantId ?? 0}`,
    ),
  );
  return matching.destinations.filter(
    (destination) =>
      !candidateKeys.has(
        `${destination.productId}:${destination.variantId ?? 0}`,
      ),
  );
}

function matchCandidateReason(
  match: VariantMatchPreview,
  destination: MatchDestinationPreview,
) {
  const reasons: string[] = [];
  if (
    match.normalizedIdentifiers.ean &&
    destination.ean === match.normalizedIdentifiers.ean
  )
    reasons.push('EAN peger hertil');
  if (
    match.normalizedIdentifiers.sku &&
    destination.sku?.toLocaleUpperCase() ===
      match.normalizedIdentifiers.sku.toLocaleUpperCase()
  )
    reasons.push('SKU peger hertil');
  return reasons.join(' og ');
}

function matchGuidance(match: VariantMatchPreview | undefined) {
  if (!match) return '';
  if (match.reason === 'IDENTIFIERS_CONFLICT')
    return 'EAN og SKU peger på to forskellige produkter i PrestaShop. Vælg det produkt, som leverandørvarianten faktisk tilhører.';
  if (match.status === 'ambiguous')
    return 'Flere produkter passer til leverandørens oplysninger. Vælg det korrekte produkt, eller spring varianten over.';
  if (match.status === 'unmatched')
    return 'ProductSync fandt ikke et eksisterende produkt. Opret det som nyt, eller spring det over, så det ikke kommer med i planen.';
  return '';
}

const matchCounts = computed(() => {
  const matching = mappingPreview.value?.matchingPreview;
  const variants = matching?.status === 'ready' ? matching.variants : [];
  return {
    all: variants.length,
    safe: variants.filter((match) => isSafeMatch(match)).length,
    review: variants.filter((match) => match.status === 'ambiguous').length,
    unmatched: variants.filter((match) => match.status === 'unmatched').length,
  };
});

const temporaryMatchChoiceCount = computed(
  () => Object.values(temporaryMatchChoices.value).filter(Boolean).length,
);

const unsavedMatchChoiceCount = computed(
  () =>
    Object.entries(temporaryMatchChoices.value).filter(
      ([key, choice]) => choice && savedMatchChoices.value[key] !== choice,
    ).length,
);

const savedMatchChoiceCount = computed(
  () =>
    Object.entries(savedMatchChoices.value).filter(
      ([key, choice]) => temporaryMatchChoices.value[key] === choice,
    ).length,
);

function matchChoiceCountLabel(count: number, saved: boolean) {
  if (count === 1) return saved ? '1 gemt' : '1 ikke-gemt';
  return `${count} ${saved ? 'gemte' : 'ikke-gemte'}`;
}

function createId() {
  return crypto.randomUUID();
}

function markMatchChoiceChanged(key: string) {
  if (savedMatchChoices.value[key] === temporaryMatchChoices.value[key]) return;
  delete matchDecisionIds.value[key];
  matchChoicesError.value = '';
  conflictPreview.value = null;
  conflictError.value = '';
  temporaryConflictChoices.value = {};
  changePlanPreview.value = null;
  planApproval.value = null;
  approvalConfirmed.value = false;
  approvalError.value = '';
  changePlanError.value = '';
  excludedNewVariantCount.value = 0;
}

function commandFromChoice(choice: string): ManualMatchCommand {
  if (choice === 'create-new' || choice === 'ignore') {
    return { action: choice, destination: null, note: null };
  }
  const [, productId, variantId] = choice.split(':');
  return {
    action: 'select-existing',
    destination: {
      productId: Number(productId),
      variantId: Number(variantId) === 0 ? null : Number(variantId),
    },
    note: null,
  };
}

async function saveMatchChoices() {
  if (!importRunId.value) return;
  matchChoicesSaving.value = true;
  matchChoicesError.value = '';
  let failed = false;
  for (const [key, choice] of Object.entries(temporaryMatchChoices.value)) {
    if (!choice || savedMatchChoices.value[key] === choice) continue;
    const separatorIndex = key.lastIndexOf(':');
    const candidateKey = key.slice(0, separatorIndex);
    const variantIndexText = key.slice(separatorIndex + 1);
    const match = variantMatch(candidateKey, Number(variantIndexText));
    if (!match) continue;
    const decisionId = matchDecisionIds.value[key] ?? createId();
    matchDecisionIds.value[key] = decisionId;
    try {
      await saveManualMatchDecision({
        decisionId,
        importRunId: importRunId.value,
        automaticMatch: match,
        command: commandFromChoice(choice),
      });
      savedMatchChoices.value[key] = choice;
      conflictPreview.value = null;
      temporaryConflictChoices.value = {};
      changePlanPreview.value = null;
      changePlanError.value = '';
      excludedNewVariantCount.value = 0;
    } catch (error) {
      failed = true;
      matchChoicesError.value =
        error instanceof ManualMatchDecisionRequestError &&
        error.code === 'CONFLICT'
          ? 'Et beslutnings-id var allerede brugt. Vælg handlingen igen og prøv på ny.'
          : 'Et eller flere matchvalg kunne ikke gemmes. Prøv igen.';
    }
  }
  matchChoicesSaving.value = false;
  if (!failed) matchChoicesError.value = '';
}

const conflictPreviewReady = computed(
  () => savedMatchChoiceCount.value > 0 && unsavedMatchChoiceCount.value === 0,
);

function selectedMappings() {
  return Object.entries(mappingSelections.value)
    .filter((entry): entry is [string, MappingChoice] => entry[1] !== '')
    .map(([sourceField, target]) => ({
      sourceField,
      target,
      ...(target === 'variant.supplierStockStatus'
        ? {
            stockStatusRules: Object.entries(
              stockStatusSelections.value[sourceField] ?? {},
            )
              .filter(
                (entry): entry is [string, StockStatus] => entry[1] !== '',
              )
              .map(([sourceValue, targetStatus]) => ({
                sourceValue,
                targetStatus,
              })),
          }
        : {}),
    }));
}

async function loadConflictPreview() {
  if (!selectedFile.value || !importRunId.value || !conflictPreviewReady.value)
    return;
  conflictLoading.value = true;
  conflictError.value = '';
  conflictPreview.value = null;
  temporaryConflictChoices.value = {};
  conflictDecisionIds.value = {};
  savedConflictChoices.value = {};
  changePlanPreview.value = null;
  changePlanError.value = '';
  excludedNewVariantCount.value = 0;
  conflictChoicesError.value = '';
  try {
    const result = await requestConflictPreview({
      importRunId: importRunId.value,
      sourceName: selectedFile.value.name,
      format: format.value,
      content: await selectedFile.value.text(),
      mappings: selectedMappings(),
      ...(format.value === 'csv'
        ? { delimiter: delimiter.value }
        : { recordPath: recordPath.value }),
    });
    conflictPreview.value = result;
    conflictDecisionIds.value = {};
    savedConflictChoices.value = {};
    conflictChoicesError.value = '';
    temporaryConflictChoices.value = Object.fromEntries(
      result.items.flatMap((item) =>
        item.comparisons.map((comparison) => [
          conflictChoiceKey(item, comparison),
          comparison.defaultAction,
        ]),
      ),
    );
  } catch (error) {
    conflictError.value =
      error instanceof ImportPreviewError && error.detail
        ? error.detail
        : 'Datakonflikterne kunne ikke genopbygges. Kontrollér fil, feltforbindelser og gemte matchvalg igen.';
  } finally {
    conflictLoading.value = false;
  }
}

function conflictChoiceKey(
  item: ConflictPreview['items'][number],
  comparison: ConflictPreview['items'][number]['comparisons'][number],
) {
  return `${item.decisionId}:${comparison.field}`;
}

const supplierConflictChoiceCount = computed(
  () =>
    Object.values(temporaryConflictChoices.value).filter(
      (choice) => choice === 'use-supplier',
    ).length,
);

const unsavedConflictChoiceCount = computed(
  () =>
    Object.entries(temporaryConflictChoices.value).filter(
      ([key, choice]) => savedConflictChoices.value[key] !== choice,
    ).length,
);

const savedConflictChoiceCount = computed(
  () =>
    Object.entries(savedConflictChoices.value).filter(
      ([key, choice]) => temporaryConflictChoices.value[key] === choice,
    ).length,
);

function conflictNeedsReview(
  comparison: ConflictPreview['items'][number]['comparisons'][number],
) {
  return ['review', 'explicit-approval', 'blocked'].includes(
    comparison.outcome,
  );
}

function conflictMatchesSearch(
  item: ConflictPreview['items'][number],
  comparison: ConflictPreview['items'][number]['comparisons'][number],
) {
  const query = conflictSearch.value.trim().toLocaleLowerCase('da-DK');
  if (!query) return true;
  return [
    conflictItemLabel(item),
    conflictVariant(item)?.supplierSku,
    conflictVariant(item)?.ean,
    conflictFieldLabels[comparison.field] ?? comparison.field,
    displayConflictValue(comparison.existingValue),
    displayConflictValue(comparison.supplierValue),
    conflictOutcomeLabels[comparison.outcome],
  ].some((value) => value?.toLocaleLowerCase('da-DK').includes(query));
}

function conflictMatchesFilter(
  item: ConflictPreview['items'][number],
  comparison: ConflictPreview['items'][number]['comparisons'][number],
) {
  if (conflictFilter.value === 'review') return conflictNeedsReview(comparison);
  if (conflictFilter.value === 'blocked')
    return comparison.outcome === 'blocked';
  if (conflictFilter.value === 'unsaved') {
    const key = conflictChoiceKey(item, comparison);
    return (
      savedConflictChoices.value[key] !== temporaryConflictChoices.value[key]
    );
  }
  return true;
}

const reviewConflictCount = computed(
  () =>
    conflictPreview.value?.items.reduce(
      (count, item) =>
        count + item.comparisons.filter(conflictNeedsReview).length,
      0,
    ) ?? 0,
);

const visibleConflictItems = computed(() =>
  (conflictPreview.value?.items ?? [])
    .map((item) => ({
      item,
      comparisons: item.comparisons.filter(
        (comparison) =>
          conflictMatchesFilter(item, comparison) &&
          conflictMatchesSearch(item, comparison),
      ),
    }))
    .filter(
      ({ item, comparisons }) =>
        comparisons.length > 0 ||
        (conflictFilter.value === 'all' &&
          !conflictSearch.value.trim() &&
          item.status !== 'compare-existing'),
    ),
);

const visibleConflictCount = computed(() =>
  visibleConflictItems.value.reduce(
    (count, entry) => count + entry.comparisons.length,
    0,
  ),
);

function markConflictChoiceChanged(key: string) {
  if (savedConflictChoices.value[key] === temporaryConflictChoices.value[key])
    return;
  delete conflictDecisionIds.value[key];
  conflictChoicesError.value = '';
  changePlanPreview.value = null;
  changePlanError.value = '';
}

async function saveConflictChoices() {
  if (!selectedFile.value || !importRunId.value || !conflictPreview.value)
    return;
  conflictChoicesSaving.value = true;
  conflictChoicesError.value = '';
  const source = {
    importRunId: importRunId.value,
    sourceName: selectedFile.value.name,
    format: format.value,
    content: await selectedFile.value.text(),
    mappings: selectedMappings(),
    ...(format.value === 'csv'
      ? { delimiter: delimiter.value }
      : { recordPath: recordPath.value }),
  };
  let failed = false;
  for (const item of conflictPreview.value.items) {
    if (item.status !== 'compare-existing') continue;
    for (const comparison of item.comparisons) {
      const key = conflictChoiceKey(item, comparison);
      const action = temporaryConflictChoices.value[key];
      if (!action || savedConflictChoices.value[key] === action) continue;
      const decisionId = conflictDecisionIds.value[key] ?? createId();
      conflictDecisionIds.value[key] = decisionId;
      try {
        await saveConflictDecision({
          ...source,
          decision: {
            decisionId,
            candidateKey: item.candidateKey,
            sourceVariantIndex: item.sourceVariantIndex,
            field: comparison.field,
            action,
            note: null,
          },
        });
        savedConflictChoices.value[key] = action;
      } catch (error) {
        failed = true;
        conflictChoicesError.value =
          error instanceof ConflictDecisionRequestError &&
          error.code === 'CONFLICT'
            ? 'Konfliktgrundlaget er ændret. Kontrollér datakonflikterne igen før du gemmer.'
            : 'Et eller flere konfliktvalg kunne ikke gemmes. Prøv igen.';
      }
    }
  }
  conflictChoicesSaving.value = false;
  if (!failed) {
    conflictChoicesError.value = '';
    changePlanPreview.value = null;
  }
}

async function loadChangePlanPreview() {
  if (!selectedFile.value || !importRunId.value || !conflictPreview.value)
    return;
  changePlanLoading.value = true;
  changePlanError.value = '';
  changePlanPreview.value = null;
  approvalBasisFingerprint.value = '';
  approvalConfirmed.value = false;
  approvalNote.value = '';
  approvalId.value = '';
  planApproval.value = null;
  approvalError.value = '';
  try {
    const result = await requestChangePlanPreview({
      importRunId: importRunId.value,
      sourceName: selectedFile.value.name,
      format: format.value,
      content: await selectedFile.value.text(),
      mappings: selectedMappings(),
      ...(format.value === 'csv'
        ? { delimiter: delimiter.value }
        : { recordPath: recordPath.value }),
    });
    changePlanPreview.value = result.plan;
    approvalBasisFingerprint.value = result.approvalBasisFingerprint;
    excludedNewVariantCount.value = result.excludedNewVariantCount;
    activePhase.value = 4;
  } catch (error) {
    changePlanError.value =
      error instanceof ChangePlanPreviewRequestError &&
      error.code === 'CONFLICT'
        ? 'Planen kunne ikke dannes med de gemte valg. Hent datakonflikterne igen, kontrollér valgene og prøv derefter igen.'
        : 'Den skrivefri ændringsplan kunne ikke indlæses. Prøv igen.';
  } finally {
    changePlanLoading.value = false;
  }
}

async function saveChangePlanApproval() {
  if (
    !selectedFile.value ||
    !importRunId.value ||
    !changePlanPreview.value ||
    !approvalBasisFingerprint.value ||
    !approvalConfirmed.value
  )
    return;
  approvalSaving.value = true;
  approvalError.value = '';
  approvalId.value ||= createId();
  try {
    planApproval.value = await approveChangePlan({
      importRunId: importRunId.value,
      sourceName: selectedFile.value.name,
      format: format.value,
      content: await selectedFile.value.text(),
      mappings: selectedMappings(),
      ...(format.value === 'csv'
        ? { delimiter: delimiter.value }
        : { recordPath: recordPath.value }),
      expectedApprovalBasisFingerprint: approvalBasisFingerprint.value,
      approval: {
        approvalId: approvalId.value,
        confirmed: true,
        note: approvalNote.value.trim() || null,
      },
    });
  } catch (error) {
    approvalError.value =
      error instanceof ChangePlanPreviewRequestError &&
      error.code === 'CONFLICT'
        ? 'Ændringsgrundlaget er ændret. Vis ændringsplanen igen før godkendelse.'
        : 'Ændringsplanen kunne ikke godkendes. Prøv igen.';
  } finally {
    approvalSaving.value = false;
  }
}

function supplierConflictChoiceLabel(count: number) {
  return count === 1
    ? '1 midlertidigt leverandørvalg'
    : `${count} midlertidige leverandørvalg`;
}

function conflictChoiceLabel(
  item: ConflictPreview['items'][number],
  comparison: ConflictPreview['items'][number]['comparisons'][number],
) {
  return `${conflictItemLabel(item)} – ${conflictFieldLabels[comparison.field] ?? comparison.field}`;
}

function conflictVariant(item: ConflictPreview['items'][number]) {
  const candidate = mappingPreview.value?.normalizedPreview?.candidates.find(
    (entry) => entry.candidateKey === item.candidateKey,
  );
  return candidate?.product.variants[item.sourceVariantIndex];
}

function conflictItemLabel(item: ConflictPreview['items'][number]) {
  const variant = conflictVariant(item);
  return (
    variant?.name ??
    variant?.supplierSku ??
    `Post ${item.sourceRecordIndex + 1}`
  );
}

const conflictFieldLabels: Record<string, string> = {
  ean: 'EAN',
  purchasePrice: 'Indkøbspris',
  weightGrams: 'Vægt',
  supplierStock: 'Leverandørlager',
};

const conflictOutcomeLabels: Record<string, string> = {
  unchanged: 'Ingen ændring',
  review: 'Skal vurderes',
  'explicit-approval': 'Kræver særskilt godkendelse',
  protected: 'Beskyttet',
  informational: 'Kun information',
  blocked: 'Blokeret',
};

function displayConflictValue(value: unknown): string {
  if (value === null || value === undefined || value === '')
    return 'Ikke udfyldt';
  if (Array.isArray(value))
    return value.length ? value.join(', ') : 'Ikke udfyldt';
  if (typeof value === 'object') {
    const stock = value as {
      status?: string;
      reportedQuantity?: number | null;
    };
    if (stock.status) {
      const quantity = stock.reportedQuantity;
      return `${stockStatusLabel(stock.status as StockStatus)}${quantity == null ? '' : ` · ${quantity} stk.`}`;
    }
    return JSON.stringify(value);
  }
  return String(value);
}

function mappingChoiceForTarget(
  target: Record<string, unknown>,
): MappingChoice | '' {
  if (target.kind === 'money' && target.field === 'variant.purchasePrice') {
    return 'variant.purchasePriceDkk';
  }
  if (target.kind === 'named-value' && target.field === 'variant.attribute') {
    if (target.name === 'Farve') return 'variant.attributeColour';
    if (target.name === 'Størrelse') return 'variant.attributeSize';
    return '';
  }
  if (target.kind !== 'field') return '';
  const choices: Partial<Record<string, MappingChoice>> = {
    'group.externalGroupReference': 'group.externalGroupReference',
    'group.name': 'group.name',
    'variant.supplierSku': 'variant.supplierSku',
    'variant.ean': 'variant.ean',
    'variant.name': 'variant.name',
    'variant.dimensions.weightGrams': 'variant.weightGrams',
    'variant.supplierStock.status': 'variant.supplierStockStatus',
  };
  return typeof target.field === 'string' ? (choices[target.field] ?? '') : '';
}

function stockRulesFromTransformations(
  transformations: Array<Record<string, unknown>>,
): Array<{ sourceValue: string; targetStatus: StockStatus }> {
  const transformation = transformations.find(
    (candidate) => candidate.kind === 'map-stock-status',
  );
  if (!transformation || !Array.isArray(transformation.values)) return [];
  return transformation.values.filter(
    (value): value is { sourceValue: string; targetStatus: StockStatus } => {
      if (!value || typeof value !== 'object') return false;
      const rule = value as Record<string, unknown>;
      return (
        typeof rule.sourceValue === 'string' &&
        ['available', 'limited', 'unavailable', 'unknown'].includes(
          String(rule.targetStatus),
        )
      );
    },
  );
}

function applySelectedProfile() {
  profileApplicationMessage.value = '';
  if (!preview.value || !selectedProfileId.value) return;
  const stored = availableProfiles.value.find(
    (candidate) => candidate.profile.profileId === selectedProfileId.value,
  );
  if (!stored) return;
  if (stored.profile.source.format !== preview.value.format) {
    profileApplicationMessage.value =
      'Den valgte profil bruger en anden filtype og er derfor ikke anvendt.';
    return;
  }

  mappingSelections.value = Object.fromEntries(
    preview.value.discoveredFields.map((field) => [field, '']),
  );
  stockStatusSelections.value = Object.fromEntries(
    preview.value.discoveredFields.map((field) => [field, {}]),
  );
  let appliedMappings = 0;
  const missingSourceFields: string[] = [];
  for (const mapping of stored.profile.mappings) {
    if (!preview.value.discoveredFields.includes(mapping.sourceField)) {
      missingSourceFields.push(mapping.sourceField);
      continue;
    }
    const choice = mappingChoiceForTarget(mapping.target);
    if (!choice) continue;
    mappingSelections.value[mapping.sourceField] = choice;
    appliedMappings += 1;
    if (choice === 'variant.supplierStockStatus') {
      const rules = stockRulesFromTransformations(mapping.transformations);
      stockStatusSelections.value[mapping.sourceField] = Object.fromEntries(
        distinctSourceValues(mapping.sourceField).map((sourceValue) => {
          const rule = rules.find(
            (candidate) =>
              candidate.sourceValue.toLocaleLowerCase('en-US') ===
              sourceValue.toLocaleLowerCase('en-US'),
          );
          return [sourceValue, rule?.targetStatus ?? ''];
        }),
      );
    }
  }
  invalidateConnectionPreview();
  if (missingSourceFields.length > 0) {
    mappingDetailsOpen.value = true;
    profileApplicationMessage.value = `${stored.profile.name} version ${stored.version} udfyldte ${appliedMappings} feltforbindelser. ${missingSourceFields.length} forventet ${missingSourceFields.length === 1 ? 'kolonne mangler' : 'kolonner mangler'} i filen: ${missingSourceFields.join(', ')}. Kontrollér forbindelserne før næste trin.`;
  } else {
    profileApplicationMessage.value = `${stored.profile.name} version ${stored.version} udfyldte ${appliedMappings} feltforbindelser. Kontrollér dem før næste trin.`;
  }
}

function selectExistingProfile() {
  profileApplicationMessage.value = '';
  const stored = availableProfiles.value.find(
    (candidate) => candidate.profile.profileId === selectedProfileId.value,
  );
  if (!stored) {
    applySuggestedMappings();
    return;
  }
  if (!preview.value) {
    format.value = stored.profile.source.format;
    if (stored.profile.source.format === 'csv') {
      delimiter.value = stored.profile.source.delimiter;
    } else {
      recordPath.value = stored.profile.source.recordPath;
    }
  }
  applySelectedProfile();
}

async function loadProfiles() {
  profilesLoading.value = true;
  profilesError.value = '';
  try {
    availableProfiles.value = await listSupplierMappingProfiles();
  } catch {
    profilesError.value = 'Gemte leverandørprofiler kunne ikke hentes.';
  } finally {
    profilesLoading.value = false;
  }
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
    applySuggestedMappings();
    applySelectedProfile();
  } catch (error) {
    errorMessage.value =
      error instanceof ImportPreviewError && error.detail
        ? error.detail
        : 'Filen kunne ikke forhåndsvises. Kontrollér formatet og prøv igen.';
  } finally {
    loading.value = false;
  }
}

async function previewConnections() {
  if (!selectedFile.value || !preview.value) return;
  mappingError.value = '';
  mappingPreview.value = null;
  profileError.value = '';
  savedProfile.value = null;
  const mappings = selectedMappings();
  if (mappings.length === 0) {
    mappingError.value = 'Forbind mindst ét leverandørfelt for at fortsætte.';
    mappingDetailsOpen.value = true;
    return;
  }
  if (
    new Set(mappings.map((mapping) => mapping.target)).size !== mappings.length
  ) {
    mappingError.value = 'Det samme ProductSync-felt må kun vælges én gang.';
    mappingDetailsOpen.value = true;
    return;
  }
  const incompleteStockField = mappings.find(
    (mapping) =>
      mapping.target === 'variant.supplierStockStatus' &&
      mapping.stockStatusRules?.length !==
        distinctSourceValues(mapping.sourceField).length,
  );
  if (incompleteStockField) {
    mappingError.value = 'Vælg betydningen af alle leverandørens lagerværdier.';
    mappingDetailsOpen.value = true;
    return;
  }

  mappingLoading.value = true;
  try {
    mappingPreview.value = await requestMappingPreview({
      sourceName: selectedFile.value.name,
      format: format.value,
      content: await selectedFile.value.text(),
      mappings,
      ...(format.value === 'csv'
        ? { delimiter: delimiter.value }
        : { recordPath: recordPath.value }),
    });
    importRunId.value = createId();
    matchDecisionIds.value = {};
    savedMatchChoices.value = {};
    temporaryMatchChoices.value = {};
    matchChoicesError.value = '';
    conflictPreview.value = null;
    conflictError.value = '';
    changePlanPreview.value = null;
    changePlanError.value = '';
    excludedNewVariantCount.value = 0;
    if (!mappingPreview.value.success) {
      mappingError.value =
        mappingPreview.value.profileIssues
          ?.map((issue) => issue.message)
          .join(' ') ?? 'Felterne kunne ikke forbindes.';
      mappingDetailsOpen.value = true;
    }
  } catch (error) {
    mappingError.value =
      error instanceof ImportPreviewError && error.detail
        ? error.detail
        : 'Forhåndsvisningen af de forbundne felter mislykkedes.';
    mappingDetailsOpen.value = true;
  } finally {
    mappingLoading.value = false;
  }
}

async function saveProfile() {
  const name = profileName.value.trim();
  const profileDocument = mappingPreview.value?.profileDocument;
  profileError.value = '';
  savedProfile.value = null;
  if (!name) {
    profileError.value = 'Skriv et navn til leverandørprofilen.';
    return;
  }
  if (!profileDocument || !mappingPreview.value?.success) {
    profileError.value = 'Kontrollér feltforbindelserne igen før gemning.';
    return;
  }

  profileSaving.value = true;
  try {
    savedProfile.value = await createSupplierMappingProfile({
      name,
      ...profileDocument,
    });
    availableProfiles.value = [
      savedProfile.value,
      ...availableProfiles.value.filter(
        (candidate) =>
          candidate.profile.profileId !== savedProfile.value?.profile.profileId,
      ),
    ];
    selectedProfileId.value = savedProfile.value.profile.profileId;
  } catch (error) {
    profileError.value =
      error instanceof SupplierMappingProfileRequestError &&
      error.code === 'PROFILE_ALREADY_EXISTS'
        ? 'Der findes allerede en leverandørprofil med dette navn.'
        : 'Leverandørprofilen kunne ikke gemmes. Prøv igen.';
  } finally {
    profileSaving.value = false;
  }
}

onMounted(loadProfiles);
</script>

<template>
  <main class="dashboard import-page">
    <header class="page-heading">
      <div>
        <p class="eyebrow">Leverandørdata</p>
        <h1>Importér fil</h1>
        <p>Kontrollér filens indhold, før du går videre til felttilknytning.</p>
      </div>

      <span class="safety-badge">Kun forhåndsvisning</span>
    </header>

    <nav class="import-phases" aria-label="Importens fire faser">
      <button
        v-for="phase in phaseOptions"
        :key="phase.number"
        type="button"
        :class="{ 'is-active': activePhase === phase.number }"
        :disabled="
          (phase.number === 2 && !preview) ||
          (phase.number === 3 && !mappingPreview?.success) ||
          (phase.number === 4 && !changePlanPreview)
        "
        @click="activePhase = phase.number"
      >
        <span>Fase {{ phase.number }}</span>
        <strong>{{ phase.label }}</strong>
      </button>
    </nav>

    <aside class="phase-explanation" role="note">
      <strong>
        {{
          [
            'Vælg og kontrollér leverandørfilen',
            'Fortæl ProductSync, hvad leverandørens kolonner betyder',
            'Sammenlign produkterne med PrestaShop og gennemgå forskelle',
            'Kontrollér den samlede plan, før du godkender',
          ][activePhase - 1]
        }}
      </strong>
      <span>
        {{
          [
            'Filen læses kun. Intet bliver gemt eller sendt til PrestaShop.',
            'Du ser forslag og kan rette dem. PrestaShop bliver ikke ændret.',
            'Match og konfliktvalg gemmes som dokumentation, men ændrer ikke PrestaShop.',
            'Godkendelse og selve synkroniseringen er to separate handlinger.',
          ][activePhase - 1]
        }}
      </span>
    </aside>

    <section
      v-show="activePhase === 1"
      class="import-card"
      aria-labelledby="source-heading"
    >
      <div class="form-heading">
        <div>
          <p class="eyebrow">Fase 1</p>
          <h2 id="source-heading">Vælg leverandørfil</h2>
        </div>
      </div>

      <details class="saved-setup">
        <summary>Brug en tidligere opsætning <span>(valgfrit)</span></summary>
        <label class="profile-selector">
          Tidligere leverandøropsætning
          <select
            v-model="selectedProfileId"
            :disabled="profilesLoading"
            @change="selectExistingProfile"
          >
            <option value="">
              {{
                profilesLoading
                  ? 'Henter opsætninger…'
                  : 'Brug forslag ud fra filen'
              }}
            </option>
            <option
              v-for="stored in availableProfiles"
              :key="stored.profile.profileId"
              :value="stored.profile.profileId"
            >
              {{ stored.profile.name }} (version {{ stored.version }})
            </option>
          </select>
          <small>
            Vælg kun en tidligere opsætning, hvis den samme leverandør og
            filtype er brugt før. Det starter ikke en import.
          </small>
        </label>
      </details>
      <p v-if="profilesError" class="error-message" role="alert">
        {{ profilesError }}
      </p>

      <label class="file-picker">
        <span>CSV- eller XML-fil</span>
        <input
          type="file"
          accept=".csv,.xml,text/csv,application/xml,text/xml"
          @change="selectFile"
        />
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
          />
          <small>Angiv elementerne fra roden adskilt med punktum.</small>
        </label>
      </div>

      <p v-if="errorMessage" class="error-message" role="alert">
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
      v-if="mappingPreview?.success && mappingPreview.matchingPreview"
      v-show="activePhase === 3"
      class="matching-preview-card"
      aria-labelledby="matching-preview-heading"
    >
      <div class="preview-summary">
        <div>
          <p class="eyebrow">Fase 3 · Produktmatch</p>
          <h2 id="matching-preview-heading">Sammenligning med PrestaShop</h2>
          <p v-if="mappingPreview.matchingPreview.status === 'ready'">
            {{ mappingPreview.matchingPreview.productsScanned }} produkter i
            PrestaShop blev undersøgt.
          </p>
          <p v-else>
            PrestaShop kunne ikke læses lige nu. Feltforbindelserne kan stadig
            kontrolleres.
          </p>
        </div>
        <span class="safety-badge">Kun forhåndsvisning</span>
      </div>

      <div
        v-if="mappingPreview.matchingPreview.status === 'ready'"
        class="match-review"
      >
        <div class="match-summary" aria-label="Filtrér matchresultater">
          <button
            type="button"
            :class="{ active: matchFilter === 'all' }"
            @click="matchFilter = 'all'"
          >
            Alle {{ matchCounts.all }}
          </button>
          <button
            type="button"
            :class="{ active: matchFilter === 'safe' }"
            @click="matchFilter = 'safe'"
          >
            Sikre {{ matchCounts.safe }}
          </button>
          <button
            type="button"
            :class="{ active: matchFilter === 'review' }"
            @click="matchFilter = 'review'"
          >
            Til vurdering {{ matchCounts.review }}
          </button>
          <button
            type="button"
            :class="{ active: matchFilter === 'unmatched' }"
            @click="matchFilter = 'unmatched'"
          >
            Uden match {{ matchCounts.unmatched }}
          </button>
        </div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Leverandørvariant</th>
                <th>EAN</th>
                <th>SKU</th>
                <th>Matchresultat</th>
                <th>PrestaShop</th>
                <th>Medarbejderens valg</th>
              </tr>
            </thead>
            <tbody>
              <template
                v-for="candidate in mappingPreview.normalizedPreview
                  ?.candidates ?? []"
                :key="candidate.candidateKey"
              >
                <tr
                  v-for="(variant, variantIndex) in candidate.product.variants"
                  v-show="
                    matchVisible(
                      variantMatch(candidate.candidateKey, variantIndex),
                    )
                  "
                  :key="`${candidate.candidateKey}-${variant.sourceRecordIndex}`"
                >
                  <td>
                    {{
                      variant.name ??
                      variant.supplierSku ??
                      'Unavngiven variant'
                    }}
                  </td>
                  <td>{{ variant.ean ?? 'Mangler EAN' }}</td>
                  <td>{{ variant.supplierSku ?? 'Mangler SKU' }}</td>
                  <td>
                    <span
                      v-if="variantMatch(candidate.candidateKey, variantIndex)"
                      class="match-status"
                      :class="`is-${variantMatch(candidate.candidateKey, variantIndex)!.status}`"
                    >
                      {{
                        matchStatusLabel(
                          variantMatch(candidate.candidateKey, variantIndex)!,
                        )
                      }}
                    </span>
                  </td>
                  <td>
                    {{
                      matchDestinationLabel(
                        variantMatch(candidate.candidateKey, variantIndex)!,
                      )
                    }}
                  </td>
                  <td>
                    <span
                      v-if="
                        isSafeMatch(
                          variantMatch(candidate.candidateKey, variantIndex),
                        )
                      "
                      class="match-choice-fixed"
                    >
                      Automatisk sikkert match
                    </span>
                    <div v-else class="match-choice-guidance">
                      <p>
                        {{
                          matchGuidance(
                            variantMatch(candidate.candidateKey, variantIndex),
                          )
                        }}
                      </p>
                      <select
                        v-model="
                          temporaryMatchChoices[
                            matchChoiceKey(candidate.candidateKey, variantIndex)
                          ]
                        "
                        :aria-label="`Handling for ${variant.name ?? variant.supplierSku ?? 'variant'}`"
                        class="match-choice-select"
                        @change="
                          markMatchChoiceChanged(
                            matchChoiceKey(
                              candidate.candidateKey,
                              variantIndex,
                            ),
                          )
                        "
                      >
                        <option value="">
                          {{
                            variantMatch(candidate.candidateKey, variantIndex)
                              ?.status === 'unmatched'
                              ? 'Vælg hvad der skal ske'
                              : 'Vælg det korrekte PrestaShop-produkt'
                          }}
                        </option>
                        <optgroup
                          v-if="
                            matchCandidateDestinations(
                              variantMatch(
                                candidate.candidateKey,
                                variantIndex,
                              ),
                            ).length > 0
                          "
                          label="Produkter fundet via EAN eller SKU"
                        >
                          <option
                            v-for="destination in matchCandidateDestinations(
                              variantMatch(
                                candidate.candidateKey,
                                variantIndex,
                              ),
                            )"
                            :key="`${destination.productId}-${destination.variantId ?? 0}`"
                            :value="`destination:${destination.productId}:${destination.variantId ?? 0}`"
                          >
                            {{ destinationOptionLabel(destination) }} —
                            {{
                              matchCandidateReason(
                                variantMatch(
                                  candidate.candidateKey,
                                  variantIndex,
                                )!,
                                destination,
                              )
                            }}
                          </option>
                        </optgroup>
                        <optgroup label="Andre handlinger">
                          <option value="create-new">
                            Opret som nyt produkt
                          </option>
                          <option value="ignore">
                            Spring over — medtages ikke i planen
                          </option>
                        </optgroup>
                        <optgroup
                          v-if="
                            otherMatchDestinations(
                              variantMatch(
                                candidate.candidateKey,
                                variantIndex,
                              ),
                            ).length > 0
                          "
                          label="Andre eksisterende produkter (avanceret)"
                        >
                          <option
                            v-for="destination in otherMatchDestinations(
                              variantMatch(
                                candidate.candidateKey,
                                variantIndex,
                              ),
                            )"
                            :key="`other-${destination.productId}-${destination.variantId ?? 0}`"
                            :value="`destination:${destination.productId}:${destination.variantId ?? 0}`"
                          >
                            {{ destinationOptionLabel(destination) }}
                          </option>
                        </optgroup>
                      </select>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <p v-if="temporaryMatchChoiceCount > 0" class="temporary-choice-note">
          {{ matchChoiceCountLabel(savedMatchChoiceCount, true) }} og
          {{ matchChoiceCountLabel(unsavedMatchChoiceCount, false) }} matchvalg
          i denne forhåndsvisning.
        </p>
        <p v-if="matchChoicesError" class="error-message" role="alert">
          {{ matchChoicesError }}
        </p>
        <div class="form-submit match-save-actions">
          <button
            class="primary-button"
            type="button"
            :disabled="unsavedMatchChoiceCount === 0 || matchChoicesSaving"
            @click="saveMatchChoices"
          >
            {{ matchChoicesSaving ? 'Gemmer matchvalg…' : 'Gem matchvalg' }}
          </button>
          <button
            class="primary-button"
            type="button"
            :disabled="!conflictPreviewReady || conflictLoading"
            @click="loadConflictPreview"
          >
            {{
              conflictLoading
                ? 'Henter aktuelle værdier…'
                : 'Vis datakonflikter'
            }}
          </button>
        </div>
        <p v-if="conflictError" class="error-message" role="alert">
          {{ conflictError }}
        </p>
        <p
          v-if="mappingPreview.matchingPreview.destinationsTruncated"
          class="preview-note"
        >
          Listen over mulige PrestaShop-varianter er afgrænset. Søgning tilføjes
          i et senere trin.
        </p>
      </div>
      <p class="preview-note">
        Gemte matchvalg er auditspor, men er ikke godkendt som ændringer.
        PrestaShop er ikke ændret.
      </p>
    </section>

    <section
      v-if="conflictPreview"
      v-show="activePhase === 3"
      class="conflict-preview-card"
      aria-labelledby="conflict-preview-heading"
    >
      <div class="preview-summary">
        <div>
          <p class="eyebrow">Gennemgang · Datakonflikter</p>
          <h2 id="conflict-preview-heading">
            Kontrollér forskelle før godkendelse
          </h2>
          <p>De aktuelle værdier er genlæst direkte fra PrestaShop.</p>
        </div>
        <span class="safety-badge">Kun forhåndsvisning</span>
      </div>

      <div class="conflict-summary" aria-label="Opsummering af datakonflikter">
        <span>{{ conflictPreview.comparisonCount }} sammenligninger</span>
        <span>{{ conflictPreview.reviewCount }} kræver vurdering</span>
        <span :class="{ blocked: conflictPreview.blockedCount > 0 }">
          {{ conflictPreview.blockedCount }} blokerede
        </span>
      </div>

      <div class="conflict-toolbar">
        <label class="conflict-search">
          <span>Søg i konflikter</span>
          <input
            v-model="conflictSearch"
            type="search"
            placeholder="Variant, SKU, felt eller værdi"
          />
        </label>
        <div class="conflict-filter-group" aria-label="Filtrér datakonflikter">
          <button
            type="button"
            :class="{ active: conflictFilter === 'all' }"
            :aria-pressed="conflictFilter === 'all'"
            @click="conflictFilter = 'all'"
          >
            Alle {{ conflictPreview.comparisonCount }}
          </button>
          <button
            type="button"
            :class="{ active: conflictFilter === 'review' }"
            :aria-pressed="conflictFilter === 'review'"
            @click="conflictFilter = 'review'"
          >
            Kræver vurdering {{ reviewConflictCount }}
          </button>
          <button
            type="button"
            :class="{ active: conflictFilter === 'unsaved' }"
            :aria-pressed="conflictFilter === 'unsaved'"
            @click="conflictFilter = 'unsaved'"
          >
            Ikke gemt {{ unsavedConflictChoiceCount }}
          </button>
          <button
            type="button"
            :class="{ active: conflictFilter === 'blocked' }"
            :aria-pressed="conflictFilter === 'blocked'"
            @click="conflictFilter = 'blocked'"
          >
            Blokerede {{ conflictPreview.blockedCount }}
          </button>
        </div>
        <p class="conflict-result-count" aria-live="polite">
          {{ visibleConflictCount }} af
          {{ conflictPreview.comparisonCount }} sammenligninger vises
        </p>
      </div>

      <div v-if="visibleConflictItems.length === 0" class="empty-state">
        <strong>Ingen konflikter matcher visningen</strong>
        <span>Prøv et andet søgeord eller vælg et andet filter.</span>
      </div>

      <article
        v-for="entry in visibleConflictItems"
        :key="entry.item.decisionId"
        class="conflict-item"
      >
        <div class="conflict-item-heading">
          <div>
            <span>Leverandørvariant</span>
            <h3>{{ conflictItemLabel(entry.item) }}</h3>
          </div>
          <span class="status-badge" :class="`is-${entry.item.status}`">
            {{
              entry.item.status === 'compare-existing'
                ? 'Sammenlignes med eksisterende'
                : entry.item.status === 'create-new'
                  ? 'Oprettes som ny'
                  : entry.item.status === 'ignored'
                    ? 'Ignoreres'
                    : 'Destination mangler'
            }}
          </span>
        </div>

        <p v-if="entry.item.status === 'create-new'" class="preview-note">
          Varianten har ingen eksisterende destination og indeholder derfor
          ingen datakonflikter endnu.
        </p>
        <p v-else-if="entry.item.status === 'ignored'" class="preview-note">
          Varianten er udeladt efter medarbejderens gemte valg.
        </p>
        <p
          v-else-if="entry.item.status === 'destination-missing'"
          class="error-message"
        >
          Den valgte PrestaShop-destination kunne ikke længere genlæses. Vælg
          match igen før næste trin.
        </p>

        <div v-else class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Felt</th>
                <th>PrestaShop nu</th>
                <th>Leverandør</th>
                <th>Vurdering</th>
                <th>Medarbejderens valg</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="comparison in entry.comparisons"
                :key="comparison.field"
              >
                <td>
                  {{
                    conflictFieldLabels[comparison.field] ?? comparison.field
                  }}
                </td>
                <td>{{ displayConflictValue(comparison.existingValue) }}</td>
                <td>{{ displayConflictValue(comparison.supplierValue) }}</td>
                <td>
                  <span
                    class="conflict-outcome"
                    :class="`is-${comparison.outcome}`"
                  >
                    {{ conflictOutcomeLabels[comparison.outcome] }}
                  </span>
                </td>
                <td>
                  <select
                    v-if="comparison.allowedActions.includes('use-supplier')"
                    v-model="
                      temporaryConflictChoices[
                        conflictChoiceKey(entry.item, comparison)
                      ]
                    "
                    :aria-label="conflictChoiceLabel(entry.item, comparison)"
                    class="conflict-choice"
                    @change="
                      markConflictChoiceChanged(
                        conflictChoiceKey(entry.item, comparison),
                      )
                    "
                  >
                    <option value="keep-existing">Behold eksisterende</option>
                    <option value="use-supplier">Brug leverandørværdi</option>
                  </select>
                  <span v-else class="locked-conflict-choice">
                    Behold eksisterende
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </article>

      <div class="conflict-choice-summary">
        <strong>
          {{ supplierConflictChoiceLabel(supplierConflictChoiceCount) }}
        </strong>
        <span>
          {{ savedConflictChoiceCount }} gemte og
          {{ unsavedConflictChoiceCount }} ikke-gemte feltvalg.
        </span>
      </div>

      <div class="form-actions">
        <p v-if="conflictChoicesError" class="error-message" role="alert">
          {{ conflictChoicesError }}
        </p>
        <button
          type="button"
          :disabled="unsavedConflictChoiceCount === 0 || conflictChoicesSaving"
          @click="saveConflictChoices"
        >
          {{
            conflictChoicesSaving ? 'Gemmer konfliktvalg…' : 'Gem konfliktvalg'
          }}
        </button>
        <button
          type="button"
          class="secondary-button"
          :disabled="
            unsavedConflictChoiceCount > 0 ||
            conflictChoicesSaving ||
            changePlanLoading
          "
          @click="loadChangePlanPreview"
        >
          {{ changePlanLoading ? 'Danner ændringsplan…' : 'Vis ændringsplan' }}
        </button>
      </div>

      <p class="preview-note">
        Gemte konfliktvalg er auditspor, men der er endnu ikke godkendt
        ændringer. Denne visning skriver ikke til PrestaShop.
      </p>
    </section>

    <section
      v-if="changePlanPreview"
      v-show="activePhase === 4"
      class="conflict-preview-card"
      aria-labelledby="change-plan-preview-heading"
    >
      <div class="preview-summary">
        <div>
          <p class="eyebrow">Fase 4 · Skrivefri ændringsplan</p>
          <h2 id="change-plan-preview-heading">
            {{
              planApproval
                ? 'Ændringsplanen er godkendt'
                : 'Dette vil en senere godkendelse ændre'
            }}
          </h2>
          <p>
            Planen er genopbygget fra friske PrestaShop-værdier og gemte
            konfliktvalg.
          </p>
        </div>
        <span :class="planApproval ? 'status-badge is-active' : 'safety-badge'">
          {{ planApproval ? 'Godkendt' : 'Ikke godkendt' }}
        </span>
      </div>

      <div class="conflict-summary" aria-label="Opsummering af ændringsplan">
        <span>{{ changePlanPreview.summary.fieldChanges }} feltændringer</span>
        <span>{{ changePlanPreview.summary.keptExisting }} beholdes</span>
        <span>{{ changePlanPreview.summary.protectedFields }} beskyttede</span>
        <span :class="{ blocked: changePlanPreview.status === 'blocked' }">
          {{ changePlanPreview.summary.unresolvedConflicts }} blokeringer
        </span>
      </div>

      <div v-if="changePlanPreview.updates.length" class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Felt</th>
              <th>PrestaShop nu</th>
              <th>Foreslået værdi</th>
              <th>Destination</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="update in changePlanPreview.updates"
              :key="update.decisionId"
            >
              <td>{{ conflictFieldLabels[update.field] ?? update.field }}</td>
              <td>{{ displayConflictValue(update.expectedExistingValue) }}</td>
              <td>{{ displayConflictValue(update.newValue) }}</td>
              <td>
                Produkt {{ update.destination.productId
                }}<span v-if="update.destination.variantId"
                  >, variant {{ update.destination.variantId }}</span
                >
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="preview-note">
        Ingen eksisterende felter er valgt til ændring.
      </p>

      <div v-if="changePlanPreview.creations.length" class="creation-preview">
        <h3>Nye produkter som restriktive kladder</h3>
        <p class="form-help">
          De oprettes inaktive, skjulte og uden mulighed for bestilling. Selve
          oprettelsen kræver stadig en særskilt synkronisering.
        </p>
        <ul>
          <li
            v-for="creation in changePlanPreview.creations"
            :key="creation.candidateKey"
          >
            <strong>{{ creation.plan.name }}</strong>
            <span>
              Reference {{ creation.plan.reference }} ·
              {{ creation.sourceVariantIndexes.length }}
              {{
                creation.sourceVariantIndexes.length === 1
                  ? 'variant'
                  : 'varianter'
              }}
            </span>
          </li>
        </ul>
      </div>

      <ul v-if="changePlanPreview.blockers.length" class="error-message">
        <li
          v-for="blocker in changePlanPreview.blockers"
          :key="`${blocker.code}:${blocker.message}`"
        >
          {{ blocker.message }}
        </li>
      </ul>
      <p class="preview-note">
        <template v-if="planApproval">
          Planen og godkendelsen er gemt som auditspor. Der er stadig ikke
          startet en synkronisering eller skrevet til PrestaShop.
        </template>
        <template v-else>
          Planen er ikke gemt eller godkendt, og der er ikke skrevet til
          PrestaShop.
        </template>
      </p>

      <div v-if="!planApproval" class="approval-panel">
        <h3>Godkend ændringsplanen</h3>
        <p class="form-help">
          Serveren kontrollerer alle værdier igen, før godkendelsen gemmes.
          Godkendelsen starter ikke synkroniseringen.
        </p>
        <label class="approval-confirmation">
          <input v-model="approvalConfirmed" type="checkbox" />
          <span
            >Jeg har gennemgået planen og godkender de viste ændringer.</span
          >
        </label>
        <label for="change-plan-approval-note">Bemærkning (valgfri)</label>
        <textarea
          id="change-plan-approval-note"
          v-model="approvalNote"
          maxlength="1000"
          rows="3"
        />
        <div class="form-submit">
          <button
            type="button"
            class="primary-button"
            :disabled="
              !approvalConfirmed ||
              approvalSaving ||
              changePlanPreview.status !== 'ready-for-approval'
            "
            @click="saveChangePlanApproval"
          >
            {{ approvalSaving ? 'Kontrollerer og gemmer…' : 'Godkend planen' }}
          </button>
        </div>
      </div>
      <div v-else class="approval-complete" role="status">
        <div>
          <strong>Klar til næste trin</strong>
          <p>
            Godkendelsen blev gemt
            {{ new Date(planApproval.approvedAt).toLocaleString('da-DK') }}.
            PrestaShop er endnu ikke ændret.
          </p>
        </div>
        <button
          type="button"
          class="primary-button"
          @click="emit('open-synchronizations')"
        >
          Gå til synkronisering
        </button>
      </div>
      <p v-if="approvalError" class="error-message" role="alert">
        {{ approvalError }}
      </p>
    </section>

    <p v-if="changePlanError" class="error-message" role="alert">
      {{ changePlanError }}
    </p>

    <section
      v-if="preview"
      v-show="activePhase === 2"
      class="mapping-card"
      aria-labelledby="mapping-heading"
    >
      <div class="form-heading">
        <div>
          <p class="eyebrow">Fase 2</p>
          <h2 id="mapping-heading">Hvad betyder kolonnerne i denne fil?</h2>
          <p class="form-help">
            Kolonnenavnene nedenfor kommer direkte fra
            <strong>{{ preview.sourceName }}</strong> og kan hedde noget andet i
            filer fra andre leverandører. Vælg, hvilken produktoplysning hver
            kolonne indeholder.
          </p>
        </div>
      </div>
      <div class="mapping-overview" role="status">
        <div>
          <strong>ProductSync har foreslået kolonnernes betydning</strong>
          <span>
            {{ mappedFieldCount }} af
            {{ preview.discoveredFields.length }} kolonner bruges<span
              v-if="ignoredFieldCount"
            >
              · {{ ignoredFieldCount }} bruges ikke</span
            >.
          </span>
        </div>
        <span class="status-badge is-active">Forslag klar</span>
      </div>

      <details
        class="mapping-details"
        :open="mappingDetailsOpen"
        @toggle="toggleMappingDetails"
      >
        <summary>
          Vis og ret alle {{ preview.discoveredFields.length }} kolonner
        </summary>
        <div class="mapping-guide" role="note">
          <strong>Sådan læses et valg</strong>
          <span>
            <code>item_code</code> er navnet i leverandørfilen. Når du vælger
            “Variantens SKU / varenummer”, fortæller du ProductSync, hvad
            værdierne i kolonnen skal bruges som.
          </span>
        </div>
        <div class="mapping-list">
          <div v-for="field in preview.discoveredFields" :key="field">
            <div class="source-column">
              <span>Kolonne i leverandørfilen</span>
              <code>{{ field }}</code>
              <small>
                Eksempelværdi:
                <strong>{{ distinctSourceValues(field)[0] ?? '—' }}</strong>
              </small>
            </div>
            <label :for="`mapping-${field}`"> Hvad indeholder kolonnen? </label>
            <select
              :id="`mapping-${field}`"
              :aria-label="field"
              v-model="mappingSelections[field]"
              @change="invalidateConnectionPreview"
            >
              <option value="">Brug ikke dette felt</option>
              <option
                v-for="option in targetOptions"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </option>
            </select>
            <div
              v-if="mappingSelections[field] === 'variant.supplierStockStatus'"
              class="stock-rule-list"
            >
              <label
                v-for="sourceValue in distinctSourceValues(field)"
                :key="sourceValue"
              >
                <span
                  ><code>{{ sourceValue }}</code> betyder</span
                >
                <select
                  v-model="stockStatusSelections[field]![sourceValue]"
                  @change="invalidateConnectionPreview"
                >
                  <option value="">Vælg betydning</option>
                  <option
                    v-for="option in stockStatusOptions"
                    :key="option.value"
                    :value="option.value"
                  >
                    {{ option.label }}
                  </option>
                </select>
              </label>
            </div>
          </div>
        </div>
      </details>
      <p
        v-if="profileApplicationMessage"
        class="profile-application-message"
        role="status"
      >
        {{ profileApplicationMessage }}
      </p>
      <p v-if="mappingError" class="error-message" role="alert">
        {{ mappingError }}
      </p>
      <div class="form-submit">
        <button
          class="primary-button"
          type="button"
          :disabled="mappingLoading"
          @click="previewConnections"
        >
          {{
            mappingLoading
              ? 'Kontrollerer forbindelser…'
              : 'Godkend forslagene og fortsæt'
          }}
        </button>
      </div>
    </section>

    <section
      v-if="mappingPreview?.success && mappingPreview.normalizedPreview"
      v-show="activePhase === 2"
      class="normalized-preview-card"
      aria-labelledby="normalized-preview-heading"
    >
      <div class="preview-summary">
        <div>
          <p class="eyebrow">Kontrol · Produktforhåndsvisning</p>
          <h2 id="normalized-preview-heading">
            Sådan bliver produkterne forstået
          </h2>
          <p>
            {{ mappingPreview.normalizedPreview.candidateCount }} produktgruppe
            · {{ mappingPreview.normalizedPreview.issueCount }} grupperingsfejl
          </p>
        </div>
        <span class="safety-badge">Kun forhåndsvisning</span>
      </div>

      <article
        v-for="candidate in mappingPreview.normalizedPreview.candidates"
        :key="candidate.candidateKey"
        class="normalized-product"
      >
        <div class="normalized-product-heading">
          <div>
            <span>Produktgruppe</span>
            <h3>
              {{
                candidate.product.name ??
                candidate.product.externalGroupReference ??
                'Uden produktnavn'
              }}
            </h3>
            <p v-if="candidate.product.externalGroupReference">
              Reference: {{ candidate.product.externalGroupReference }}
            </p>
          </div>
          <span class="count-badge"
            >{{ candidate.product.variants.length }} varianter</span
          >
        </div>

        <div
          v-if="candidate.requiresManualGrouping || candidate.issues.length > 0"
          class="candidate-warning"
        >
          {{
            candidate.issues[0]?.message ??
            'Produktet kræver manuel gruppering.'
          }}
        </div>

        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Variant</th>
                <th>SKU</th>
                <th>EAN</th>
                <th>Egenskaber</th>
                <th>Indkøbspris</th>
                <th>Vægt</th>
                <th>Leverandørlager</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="variant in candidate.product.variants"
                :key="variant.sourceRecordIndex"
              >
                <td>{{ variant.name ?? '—' }}</td>
                <td>{{ variant.supplierSku ?? '—' }}</td>
                <td>
                  <span v-if="variant.ean">{{ variant.ean }}</span>
                  <span v-else class="missing-value">Mangler EAN</span>
                </td>
                <td>{{ attributeLabel(variant.attributes) }}</td>
                <td>
                  {{
                    variant.purchasePrice
                      ? `${variant.purchasePrice.decimalAmount} ${variant.purchasePrice.currency}`
                      : '—'
                  }}
                </td>
                <td>
                  {{
                    variant.dimensions.weightGrams === null
                      ? '—'
                      : `${variant.dimensions.weightGrams} g`
                  }}
                </td>
                <td>{{ stockStatusLabel(variant.supplierStock?.status) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </article>

      <p v-if="mappingPreview.normalizedPreview.truncated" class="preview-note">
        Kun de første 20 produktgrupper vises.
      </p>
      <p class="preview-note">
        Produktgrupperne er ikke gemt, matchet eller sendt til PrestaShop.
      </p>
      <div class="phase-continue">
        <button class="primary-button" type="button" @click="activePhase = 3">
          Fortsæt til sammenligning
        </button>
      </div>
    </section>

    <section
      v-if="mappingPreview?.success"
      v-show="activePhase === 2"
      class="mapping-result"
      aria-labelledby="mapping-result-heading"
    >
      <div class="preview-summary">
        <div>
          <p class="eyebrow">Resultat</p>
          <h2 id="mapping-result-heading">Kolonnerne er kontrolleret</h2>
          <p>
            {{ mappingPreview.recordCount }} poster ·
            {{ mappingPreview.fieldErrorCount ?? 0 }} feltfejl
          </p>
        </div>
        <span class="status-badge is-active">
          <template v-if="(mappingPreview.fieldErrorCount ?? 0) > 0">
            {{ mappingPreview.readyRecordCount ?? 0 }}
            {{
              (mappingPreview.readyRecordCount ?? 0) === 1 ? 'post' : 'poster'
            }}
            kan fortsætte
          </template>
          <template v-else>Klar til næste trin</template>
        </span>
      </div>
      <p class="mapping-result-summary">
        <template v-if="(mappingPreview.fieldErrorCount ?? 0) === 0">
          ProductSync kunne fortolke alle valgte værdier. Du behøver normalt
          ikke åbne de tekniske detaljer nedenfor.
        </template>
        <template v-else>
          Nogle værdier kræver din opmærksomhed. Den tekniske kontrol er åbnet
          nedenfor.
        </template>
      </p>
      <details
        class="mapping-value-details"
        :open="(mappingPreview.fieldErrorCount ?? 0) > 0"
      >
        <summary>Tekniske detaljer – kun ved fejl</summary>
        <p class="mapping-value-guidance">
          Brug kun denne kontrol, hvis en kolonne ikke bliver fortolket som
          forventet.
        </p>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Post</th>
                <th>Kildefelt</th>
                <th>Oprindelig værdi</th>
                <th>Fortolket værdi</th>
              </tr>
            </thead>
            <tbody>
              <template
                v-for="record in mappingPreview.records"
                :key="record.sourceRecordIndex"
              >
                <tr
                  v-for="field in record.fields"
                  :key="`${record.sourceRecordIndex}-${field.sourceField}`"
                >
                  <td>{{ record.sourceRecordIndex + 1 }}</td>
                  <td>
                    <code>{{ field.sourceField }}</code>
                  </td>
                  <td>{{ field.rawValue ?? '—' }}</td>
                  <td :class="{ 'mapping-error': !field.result.success }">
                    {{
                      field.result.success
                        ? (field.result.value ?? '—')
                        : field.result.error.message
                    }}
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <p class="preview-note">
          Kontrollen er kun en forhåndsvisning og er endnu ikke gemt.
        </p>
      </details>
    </section>

    <section
      v-if="mappingPreview?.success"
      v-show="activePhase === 2"
      class="mapping-card profile-save-card"
      aria-labelledby="profile-save-heading"
    >
      <div class="form-heading">
        <div>
          <p class="eyebrow">Valgfrit · Genbrug</p>
          <h2 id="profile-save-heading">Gem kolonnevalgene til næste gang</h2>
          <p class="form-help">
            Det er dine valg fra trin 2 og reglerne for eksempelvis lagerstatus,
            der gemmes. De kan genbruges, næste gang du modtager en fil fra
            samme leverandør.
          </p>
        </div>
        <span class="safety-badge">Starter ikke import</span>
      </div>
      <label>
        Navn på leverandørprofil
        <input
          v-model="profileName"
          maxlength="120"
          placeholder="f.eks. Centrano produktkatalog"
          @input="profileError = ''"
        />
      </label>
      <p v-if="profileError" class="error-message" role="alert">
        {{ profileError }}
      </p>
      <div v-if="savedProfile" class="profile-save-success" role="status">
        <strong>{{ savedProfile.profile.name }} er gemt</strong>
        <span>Version {{ savedProfile.version }} · Klar til genbrug</span>
      </div>
      <div class="form-submit">
        <button
          class="primary-button"
          type="button"
          :disabled="profileSaving || Boolean(savedProfile)"
          @click="saveProfile"
        >
          {{
            profileSaving
              ? 'Gemmer profil…'
              : savedProfile
                ? 'Profilen er gemt'
                : 'Gem som leverandørprofil'
          }}
        </button>
      </div>
      <p class="preview-note">
        Produktdata, produktmatch og konfliktvalg gemmes ikke i profilen.
        Handlingen starter ingen import og ændrer ikke PrestaShop.
      </p>
    </section>

    <section
      v-if="preview"
      v-show="activePhase === 1"
      class="preview-card"
      aria-labelledby="preview-heading"
    >
      <div class="preview-summary">
        <div>
          <p class="eyebrow">Sikker forhåndsvisning</p>
          <h2 id="preview-heading">
            {{ preview.sourceName }}
          </h2>
          <p>
            {{ preview.recordCount }} poster ·
            {{ preview.discoveredFields.length }} fundne felter
          </p>
        </div>
        <span class="status-badge is-active">Filen kan læses</span>
      </div>

      <div class="field-list" aria-label="Fundne felter">
        <span v-for="field in preview.discoveredFields" :key="field">{{
          field
        }}</span>
      </div>

      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Placering</th>
              <th v-for="field in preview.discoveredFields" :key="field">
                {{ field }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in preview.records" :key="record.recordIndex">
              <td>
                <strong>{{ locationLabel(record) }}</strong>
              </td>
              <td v-for="field in preview.discoveredFields" :key="field">
                {{ record.values[field] ?? '—' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="preview.truncated" class="preview-note">
        Kun de første fem poster vises.
      </p>
      <p class="preview-note">
        Der er ikke gemt data eller foretaget ændringer i PrestaShop.
      </p>
      <div class="phase-continue">
        <button class="primary-button" type="button" @click="activePhase = 2">
          Fortsæt: forstå leverandørens data
        </button>
      </div>
    </section>
  </main>
</template>

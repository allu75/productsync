export type ImportPreviewRecord = {
  recordIndex: number;
  location:
    | { kind: 'csv-row'; rowNumber: number }
    | { kind: 'xml-element'; elementPath: string; occurrence: number };
  values: Record<string, string | null>;
};

export type ImportPreview = {
  sourceName: string;
  format: 'csv' | 'xml';
  discoveredFields: string[];
  distinctValues: Record<string, string[]>;
  recordCount: number;
  records: ImportPreviewRecord[];
  truncated: boolean;
};

export type MappingChoice =
  | 'group.externalGroupReference'
  | 'group.name'
  | 'variant.supplierSku'
  | 'variant.ean'
  | 'variant.name'
  | 'variant.purchasePriceDkk'
  | 'variant.weightGrams'
  | 'variant.attributeColour'
  | 'variant.attributeSize'
  | 'variant.supplierStockStatus';

export type StockStatus = 'available' | 'limited' | 'unavailable' | 'unknown';

export type MappingPreview = {
  success: boolean;
  recordCount?: number;
  readyRecordCount?: number;
  invalidRecordCount?: number;
  fieldErrorCount?: number;
  profileIssues?: { message: string }[];
  profileDocument?: SupplierMappingProfileDocument;
  normalizedPreview?: NormalizedPreview;
  matchingPreview?: MatchingPreview;
  records?: Array<{
    sourceRecordIndex: number;
    status: 'ready' | 'has-errors';
    fields: Array<{
      sourceField: string;
      rawValue: string | null;
      result:
        | { success: true; value: string | number | null }
        | { success: false; error: { message: string } };
    }>;
  }>;
};

export type VariantMatchPreview = {
  candidateKey: string;
  sourceVariantIndex: number;
  sourceRecordIndex: number;
  status: 'safe-ean' | 'safe-sku' | 'ambiguous' | 'unmatched';
  reason:
    | 'EAN_UNIQUE'
    | 'SKU_UNIQUE'
    | 'EAN_INVALID'
    | 'EAN_DUPLICATE'
    | 'SKU_DUPLICATE'
    | 'IDENTIFIERS_CONFLICT'
    | 'NO_IDENTIFIER_MATCH';
  destination: null | {
    productId: number;
    variantId: number | null;
    ean: string | null;
    sku: string | null;
    productName?: string;
    variantLabel?: string | null;
    active?: boolean;
  };
  candidates: Array<{
    productId: number;
    variantId: number | null;
    ean: string | null;
    sku: string | null;
  }>;
  normalizedIdentifiers: {
    ean: string | null;
    sku: string | null;
    eanValidation: 'valid' | 'missing' | 'invalid-format' | 'invalid-check-digit';
  };
};

export type MatchDestinationPreview = {
  productId: number;
  variantId: number | null;
  ean: string | null;
  sku: string | null;
  productName: string;
  variantLabel: string | null;
  active: boolean;
};

export type MatchingPreview =
  | {
      status: 'ready';
      productsScanned: number;
      variants: VariantMatchPreview[];
      destinations: MatchDestinationPreview[];
      destinationsTruncated: boolean;
    }
  | { status: 'unavailable' };

export type NormalizedPreview = {
  candidateCount: number;
  actionableCandidateCount?: number;
  issueCount: number;
  truncated: boolean;
  candidates: Array<{
    candidateKey: string;
    requiresManualGrouping: boolean;
    issues: Array<{ code: string; message: string }>;
    product: {
      externalGroupReference: string | null;
      name: string | null;
      variants: Array<{
        sourceRecordIndex: number;
        supplierSku: string | null;
        ean: string | null;
        name: string | null;
        attributes: Array<{ name: string; value: string; unit: string | null }>;
        dimensions: { weightGrams: number | null };
        purchasePrice: {
          decimalAmount: string;
          currency: string;
          taxBasis: 'unknown' | 'exclusive' | 'inclusive';
        } | null;
        supplierStock: {
          status: 'unavailable' | 'limited' | 'available' | 'unknown';
        } | null;
      }>;
    };
  }>;
};

export type SupplierMappingProfileDocument = {
  source:
    | { format: 'csv'; delimiter: 'comma' | 'semicolon' }
    | { format: 'xml'; recordPath: string };
  groupingSourceField: string | null;
  mappings: Array<{
    sourceField: string;
    target: Record<string, unknown>;
    transformations: Array<Record<string, unknown>>;
  }>;
};

export type ConflictComparison = {
  field: string;
  existingValue: unknown;
  supplierValue: unknown;
  outcome:
    | 'unchanged'
    | 'review'
    | 'explicit-approval'
    | 'protected'
    | 'informational'
    | 'blocked';
  reason: string;
  defaultAction: 'keep-existing';
  allowedActions: Array<'keep-existing' | 'use-supplier'>;
};

export type ConflictPreview = {
  items: Array<{
    decisionId: string;
    candidateKey: string;
    sourceVariantIndex: number;
    sourceRecordIndex: number;
    action: 'select-existing' | 'create-new' | 'ignore';
    destination: { productId: number; variantId: number | null } | null;
    status:
      | 'compare-existing'
      | 'create-new'
      | 'ignored'
      | 'destination-missing';
    comparisons: ConflictComparison[];
  }>;
  comparisonCount: number;
  reviewCount: number;
  blockedCount: number;
};

export type MappingPreviewRequest = {
  sourceName: string;
  format: 'csv' | 'xml';
  content: string;
  delimiter?: 'comma' | 'semicolon';
  recordPath?: string;
  mappings: Array<{
    sourceField: string;
    target: MappingChoice;
    stockStatusRules?: Array<{
      sourceValue: string;
      targetStatus: StockStatus;
    }>;
  }>;
};

export class ImportPreviewError extends Error {
  constructor(
    readonly code: 'INVALID_FILE' | 'INVALID_RESPONSE' | 'REQUEST_FAILED',
    readonly detail?: string,
  ) {
    super(code);
    this.name = 'ImportPreviewError';
  }
}

function isPreview(value: unknown): value is ImportPreview {
  if (!value || typeof value !== 'object') return false;
  const preview = value as Record<string, unknown>;
  return (
    typeof preview.sourceName === 'string' &&
    (preview.format === 'csv' || preview.format === 'xml') &&
    Array.isArray(preview.discoveredFields) &&
    preview.discoveredFields.every((field) => typeof field === 'string') &&
    Boolean(preview.distinctValues) &&
    typeof preview.distinctValues === 'object' &&
    typeof preview.recordCount === 'number' &&
    Array.isArray(preview.records) &&
    typeof preview.truncated === 'boolean'
  );
}

export async function requestImportPreview(
  input: {
    sourceName: string;
    format: 'csv' | 'xml';
    content: string;
    delimiter?: 'comma' | 'semicolon';
    recordPath?: string;
  },
  fetchImplementation: typeof fetch = fetch,
): Promise<ImportPreview> {
  const response = await fetchImplementation('/api/import/preview', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (response.status === 422) {
    const body = (await response.json()) as { message?: unknown };
    throw new ImportPreviewError(
      'INVALID_FILE',
      typeof body.message === 'string' ? body.message : undefined,
    );
  }
  if (!response.ok) throw new ImportPreviewError('REQUEST_FAILED');
  const body = (await response.json()) as { preview?: unknown };
  if (!isPreview(body.preview)) {
    throw new ImportPreviewError('INVALID_RESPONSE');
  }
  return body.preview;
}

export async function requestMappingPreview(
  input: MappingPreviewRequest,
  fetchImplementation: typeof fetch = fetch,
): Promise<MappingPreview> {
  const response = await fetchImplementation('/api/import/mapping-preview', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (response.status === 422) {
    const body = (await response.json()) as { message?: unknown };
    throw new ImportPreviewError(
      'INVALID_FILE',
      typeof body.message === 'string' ? body.message : undefined,
    );
  }
  if (!response.ok) throw new ImportPreviewError('REQUEST_FAILED');
  const body = (await response.json()) as { mappingPreview?: unknown };
  if (!body.mappingPreview || typeof body.mappingPreview !== 'object') {
    throw new ImportPreviewError('INVALID_RESPONSE');
  }
  return body.mappingPreview as MappingPreview;
}

export async function requestConflictPreview(
  input: MappingPreviewRequest & { importRunId: string },
  fetchImplementation: typeof fetch = fetch,
): Promise<ConflictPreview> {
  const response = await fetchImplementation('/api/import/conflict-preview', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (response.status === 409 || response.status === 422) {
    const body = (await response.json()) as { message?: unknown };
    throw new ImportPreviewError(
      'INVALID_FILE',
      typeof body.message === 'string' ? body.message : undefined,
    );
  }
  if (!response.ok) throw new ImportPreviewError('REQUEST_FAILED');
  const body = (await response.json()) as { conflictPreview?: unknown };
  if (!body.conflictPreview || typeof body.conflictPreview !== 'object') {
    throw new ImportPreviewError('INVALID_RESPONSE');
  }
  return body.conflictPreview as ConflictPreview;
}

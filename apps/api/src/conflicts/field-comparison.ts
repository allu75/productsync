export type ComparableField =
  | 'description'
  | 'purchasePrice'
  | 'specification'
  | 'depthMillimeters'
  | 'widthMillimeters'
  | 'heightMillimeters'
  | 'weightGrams'
  | 'ean'
  | 'images'
  | 'salePrice'
  | 'categories'
  | 'supplierStock';

export type MatchAssurance = 'safe' | 'manual-confirmed' | 'unresolved';

export type ComparisonValue =
  | null
  | string
  | number
  | boolean
  | readonly string[]
  | { readonly [key: string]: string | number | boolean | null };

export type ComparisonOutcome =
  | 'unchanged'
  | 'review'
  | 'explicit-approval'
  | 'protected'
  | 'informational'
  | 'blocked';

export type ComparisonReason =
  | 'VALUES_EQUAL'
  | 'SUPPLIER_VALUE_MISSING'
  | 'MATCH_UNRESOLVED'
  | 'REGULAR_REVIEW_REQUIRED'
  | 'SEPARATE_APPROVAL_REQUIRED'
  | 'FIELD_PROTECTED'
  | 'MISSING_PROTECTED_FIELD_MAY_BE_FILLED'
  | 'SUPPLIER_STOCK_INFORMATION_ONLY';

export type FieldComparisonInput = {
  field: ComparableField;
  existingValue: ComparisonValue;
  supplierValue: ComparisonValue;
  matchAssurance: MatchAssurance;
};

export type FieldComparison = FieldComparisonInput & {
  outcome: ComparisonOutcome;
  reason: ComparisonReason;
  approvalGroup:
    | 'technical-data'
    | 'description'
    | 'purchase-price'
    | 'missing-ean'
    | 'missing-images'
    | null;
  defaultAction: 'keep-existing';
  allowedActions: Array<'keep-existing' | 'use-supplier'>;
};

function valuesEqual(
  existingValue: ComparisonValue,
  supplierValue: ComparisonValue,
): boolean {
  return JSON.stringify(existingValue) === JSON.stringify(supplierValue);
}

function isMissing(value: ComparisonValue): boolean {
  return value === null || (Array.isArray(value) && value.length === 0);
}

function result(
  input: FieldComparisonInput,
  outcome: ComparisonOutcome,
  reason: ComparisonReason,
  approvalGroup: FieldComparison['approvalGroup'],
  mayUseSupplier: boolean,
): FieldComparison {
  return {
    ...input,
    outcome,
    reason,
    approvalGroup,
    defaultAction: 'keep-existing',
    allowedActions: mayUseSupplier
      ? ['keep-existing', 'use-supplier']
      : ['keep-existing'],
  };
}

export function compareField(input: FieldComparisonInput): FieldComparison {
  if (valuesEqual(input.existingValue, input.supplierValue)) {
    return result(input, 'unchanged', 'VALUES_EQUAL', null, false);
  }
  if (isMissing(input.supplierValue)) {
    return result(input, 'unchanged', 'SUPPLIER_VALUE_MISSING', null, false);
  }
  if (input.matchAssurance === 'unresolved') {
    return result(input, 'blocked', 'MATCH_UNRESOLVED', null, false);
  }

  switch (input.field) {
    case 'salePrice':
    case 'categories':
      return result(input, 'protected', 'FIELD_PROTECTED', null, false);
    case 'ean':
      return isMissing(input.existingValue)
        ? result(
            input,
            'explicit-approval',
            'MISSING_PROTECTED_FIELD_MAY_BE_FILLED',
            'missing-ean',
            true,
          )
        : result(input, 'protected', 'FIELD_PROTECTED', null, false);
    case 'images':
      return isMissing(input.existingValue)
        ? result(
            input,
            'explicit-approval',
            'MISSING_PROTECTED_FIELD_MAY_BE_FILLED',
            'missing-images',
            true,
          )
        : result(input, 'protected', 'FIELD_PROTECTED', null, false);
    case 'description':
      return result(
        input,
        'explicit-approval',
        'SEPARATE_APPROVAL_REQUIRED',
        'description',
        true,
      );
    case 'purchasePrice':
      return result(
        input,
        'explicit-approval',
        'SEPARATE_APPROVAL_REQUIRED',
        'purchase-price',
        true,
      );
    case 'supplierStock':
      return result(
        input,
        'informational',
        'SUPPLIER_STOCK_INFORMATION_ONLY',
        null,
        false,
      );
    case 'specification':
    case 'depthMillimeters':
    case 'widthMillimeters':
    case 'heightMillimeters':
    case 'weightGrams':
      return result(
        input,
        'review',
        'REGULAR_REVIEW_REQUIRED',
        'technical-data',
        true,
      );
  }
}

export function compareFields(
  inputs: FieldComparisonInput[],
): FieldComparison[] {
  return inputs.map(compareField);
}

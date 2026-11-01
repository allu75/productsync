import type { MappingTransformation } from './mapping-profile.js';

export type TransformationValue = string | number | null;

export type TransformationTraceStep = {
  transformationIndex: number;
  kind: MappingTransformation['kind'];
  input: TransformationValue;
  output: TransformationValue;
};

export type TransformationErrorCode =
  | 'TRANSFORMATION_TYPE_MISMATCH'
  | 'DECIMAL_INVALID'
  | 'INTEGER_INVALID'
  | 'MEASUREMENT_INVALID'
  | 'STOCK_VALUE_UNMAPPED';

export type TransformationError = {
  code: TransformationErrorCode;
  message: string;
  sourceRecordIndex: number;
  sourceField: string;
  rawValue: string | null;
  transformationIndex: number;
  transformationKind: MappingTransformation['kind'];
};

export type TransformationResult =
  | {
      success: true;
      value: TransformationValue;
      trace: TransformationTraceStep[];
    }
  | {
      success: false;
      error: TransformationError;
      trace: TransformationTraceStep[];
    };

export type ApplyTransformationsInput = {
  rawValue: string | null;
  transformations: MappingTransformation[];
  sourceRecordIndex: number;
  sourceField: string;
};

class TransformationStepError extends Error {
  constructor(
    public readonly code: TransformationErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'TransformationStepError';
  }
}

function requireText(
  value: TransformationValue,
  transformationName: string,
): string | null {
  if (value === null || typeof value === 'string') {
    return value;
  }

  throw new TransformationStepError(
    'TRANSFORMATION_TYPE_MISMATCH',
    `${transformationName} forventede tekst, men modtog et tal.`,
  );
}

function parseDecimalText(
  value: TransformationValue,
  decimalSeparator: 'comma' | 'dot',
): string | null {
  const text = requireText(value, 'Decimalfortolkning');
  if (text === null) {
    return null;
  }

  const separator = decimalSeparator === 'comma' ? ',' : '.';
  const escapedSeparator = separator === '.' ? '\\.' : ',';
  const pattern = new RegExp(`^(?:0|[1-9]\\d*)(?:${escapedSeparator}\\d+)?$`);

  if (!pattern.test(text)) {
    throw new TransformationStepError(
      'DECIMAL_INVALID',
      `Værdien "${text}" er ikke et gyldigt positivt decimaltal med ${decimalSeparator === 'comma' ? 'komma' : 'punktum'}.`,
    );
  }

  const [integerPart = '0', fractionPart] = text.split(separator);
  const canonicalInteger = BigInt(integerPart).toString();
  return fractionPart === undefined
    ? canonicalInteger
    : `${canonicalInteger}.${fractionPart}`;
}

function decimalTextToMeasurement(
  value: TransformationValue,
  factor: number,
  transformationName: string,
): number | null {
  const text = requireText(value, transformationName);
  if (text === null) {
    return null;
  }

  if (!/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(text)) {
    throw new TransformationStepError(
      'MEASUREMENT_INVALID',
      `${transformationName} kræver først et valideret decimaltal med punktum.`,
    );
  }

  const result = Number(text) * factor;
  if (!Number.isFinite(result) || result < 0) {
    throw new TransformationStepError(
      'MEASUREMENT_INVALID',
      `${transformationName} gav en ugyldig måleværdi.`,
    );
  }

  return result;
}

function applyTransformation(
  value: TransformationValue,
  transformation: MappingTransformation,
): TransformationValue {
  switch (transformation.kind) {
    case 'trim': {
      const text = requireText(value, 'Trimning');
      return text?.trim() ?? null;
    }
    case 'empty-to-null': {
      const text = requireText(value, 'Tom tekst til manglende værdi');
      return text === '' ? null : text;
    }
    case 'parse-decimal':
      return parseDecimalText(value, transformation.decimalSeparator);
    case 'parse-integer': {
      const text = requireText(value, 'Heltalsfortolkning');
      if (text === null) {
        return null;
      }
      if (!/^(?:0|[1-9]\d*)$/.test(text)) {
        throw new TransformationStepError(
          'INTEGER_INVALID',
          `Værdien "${text}" er ikke et gyldigt positivt heltal.`,
        );
      }
      const integer = Number(text);
      if (!Number.isSafeInteger(integer)) {
        throw new TransformationStepError(
          'INTEGER_INVALID',
          `Værdien "${text}" er større end det understøttede heltalsinterval.`,
        );
      }
      return integer;
    }
    case 'length-to-millimeters':
      return decimalTextToMeasurement(
        value,
        transformation.sourceUnit === 'centimeter' ? 10 : 1,
        'Længdekonvertering',
      );
    case 'weight-to-grams':
      return decimalTextToMeasurement(
        value,
        transformation.sourceUnit === 'kilogram' ? 1000 : 1,
        'Vægtkonvertering',
      );
    case 'map-stock-status': {
      const text = requireText(value, 'Lagerstatusmapping');
      if (text === null) {
        return null;
      }

      const comparableValue = transformation.caseSensitive
        ? text
        : text.toLocaleLowerCase('en-US');
      const match = transformation.values.find((entry) => {
        const comparableSource = transformation.caseSensitive
          ? entry.sourceValue
          : entry.sourceValue.toLocaleLowerCase('en-US');
        return comparableSource === comparableValue;
      });

      if (match === undefined) {
        throw new TransformationStepError(
          'STOCK_VALUE_UNMAPPED',
          `Lagerværdien "${text}" findes ikke i profilens lagerregler.`,
        );
      }

      return match.targetStatus;
    }
  }
}

export function applyTransformations(
  input: ApplyTransformationsInput,
): TransformationResult {
  let value: TransformationValue = input.rawValue;
  const trace: TransformationTraceStep[] = [];

  for (const [
    transformationIndex,
    transformation,
  ] of input.transformations.entries()) {
    const stepInput = value;

    try {
      value = applyTransformation(value, transformation);
      trace.push({
        transformationIndex,
        kind: transformation.kind,
        input: stepInput,
        output: value,
      });
    } catch (error) {
      const stepError =
        error instanceof TransformationStepError
          ? error
          : new TransformationStepError(
              'TRANSFORMATION_TYPE_MISMATCH',
              'Transformationen kunne ikke udføres.',
            );

      return {
        success: false,
        error: {
          code: stepError.code,
          message: stepError.message,
          sourceRecordIndex: input.sourceRecordIndex,
          sourceField: input.sourceField,
          rawValue: input.rawValue,
          transformationIndex,
          transformationKind: transformation.kind,
        },
        trace,
      };
    }
  }

  return { success: true, value, trace };
}

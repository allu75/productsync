import {
  validateMappingProfileAgainstSource,
  type MappingProfileIssue,
  type MappingTarget,
  type SupplierMappingProfile,
} from './mapping-profile.js';
import type {
  ParsedSourceDocument,
  SourceLocation,
} from './source-document.js';
import {
  applyTransformations,
  type TransformationResult,
} from './transformation-engine.js';

export type MappingPreviewField = {
  mappingIndex: number;
  sourceField: string;
  target: MappingTarget;
  rawValue: string | null;
  result: TransformationResult;
};

export type MappingPreviewRecord = {
  sourceRecordIndex: number;
  location: SourceLocation;
  groupingRawValue: string | null;
  status: 'ready' | 'has-errors';
  fields: MappingPreviewField[];
};

export type MappingPreviewResult =
  | {
      success: false;
      profileIssues: MappingProfileIssue[];
    }
  | {
      success: true;
      sourceName: string;
      recordCount: number;
      fieldErrorCount: number;
      records: MappingPreviewRecord[];
    };

export function createMappingPreview(
  document: ParsedSourceDocument,
  profile: SupplierMappingProfile,
): MappingPreviewResult {
  const profileValidation = validateMappingProfileAgainstSource(profile, {
    format: document.format,
    discoveredFields: document.discoveredFields,
  });

  if (!profileValidation.valid) {
    return {
      success: false,
      profileIssues: profileValidation.issues,
    };
  }

  let fieldErrorCount = 0;
  const records = document.records.map((record): MappingPreviewRecord => {
    const fields = profile.mappings.map(
      (mapping, mappingIndex): MappingPreviewField => {
        const rawValue = record.values[mapping.sourceField] ?? null;
        const result = applyTransformations({
          rawValue,
          transformations: mapping.transformations,
          sourceRecordIndex: record.recordIndex,
          sourceField: mapping.sourceField,
        });

        if (!result.success) {
          fieldErrorCount += 1;
        }

        return {
          mappingIndex,
          sourceField: mapping.sourceField,
          target: mapping.target,
          rawValue,
          result,
        };
      },
    );

    return {
      sourceRecordIndex: record.recordIndex,
      location: record.location,
      groupingRawValue:
        profile.groupingSourceField === null
          ? null
          : (record.values[profile.groupingSourceField] ?? null),
      status: fields.some((field) => !field.result.success)
        ? 'has-errors'
        : 'ready',
      fields,
    };
  });

  return {
    success: true,
    sourceName: document.sourceName,
    recordCount: records.length,
    fieldErrorCount,
    records,
  };
}

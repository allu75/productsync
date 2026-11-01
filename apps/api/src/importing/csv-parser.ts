import { parse } from 'csv-parse/sync';

import {
  parsedSourceDocumentSchema,
  type ParsedSourceDocument,
} from './source-document.js';

const MAX_RECORD_SIZE = 1_000_000;

export const csvDelimiterSchema = ['comma', 'semicolon'] as const;

export type CsvDelimiter = (typeof csvDelimiterSchema)[number];

export type ParseCsvSourceInput = {
  sourceName: string;
  content: string;
  delimiter: CsvDelimiter;
};

export type CsvSourceErrorCode =
  | 'CSV_INVALID_FORMAT'
  | 'CSV_MISSING_HEADER'
  | 'CSV_EMPTY_HEADER'
  | 'CSV_DUPLICATE_HEADER';

type CsvRowWithInfo = {
  record: string[];
  info: {
    lines: number;
  };
};

export class CsvSourceError extends Error {
  constructor(
    public readonly code: CsvSourceErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'CsvSourceError';
  }
}

const delimiterCharacters: Record<CsvDelimiter, string> = {
  comma: ',',
  semicolon: ';',
};

function parseRows(input: ParseCsvSourceInput): CsvRowWithInfo[] {
  try {
    return parse(input.content, {
      bom: true,
      delimiter: delimiterCharacters[input.delimiter],
      info: true,
      max_record_size: MAX_RECORD_SIZE,
      relax_column_count: false,
      skip_empty_lines: true,
      trim: false,
    }) as unknown as CsvRowWithInfo[];
  } catch (error) {
    throw new CsvSourceError(
      'CSV_INVALID_FORMAT',
      `CSV-filen kunne ikke læses: ${error instanceof Error ? error.message : 'ukendt fejl'}`,
      { cause: error },
    );
  }
}

function validateHeaders(headers: string[]): void {
  if (headers.length === 0) {
    throw new CsvSourceError(
      'CSV_MISSING_HEADER',
      'CSV-filen mangler en kolonneoverskrift.',
    );
  }

  const emptyHeaderIndex = headers.findIndex((header) => header.length === 0);
  if (emptyHeaderIndex !== -1) {
    throw new CsvSourceError(
      'CSV_EMPTY_HEADER',
      `Kolonne ${emptyHeaderIndex + 1} har ikke noget navn.`,
    );
  }

  const duplicateHeader = headers.find(
    (header, index) => headers.indexOf(header) !== index,
  );
  if (duplicateHeader !== undefined) {
    throw new CsvSourceError(
      'CSV_DUPLICATE_HEADER',
      `Kolonnenavnet "${duplicateHeader}" forekommer flere gange.`,
    );
  }
}

export function parseCsvSource(
  input: ParseCsvSourceInput,
): ParsedSourceDocument {
  const rows = parseRows(input);
  const headerRow = rows[0];

  if (headerRow === undefined) {
    throw new CsvSourceError(
      'CSV_MISSING_HEADER',
      'CSV-filen er tom eller mangler en kolonneoverskrift.',
    );
  }

  const headers = headerRow.record.map((header) => header.trim());
  validateHeaders(headers);

  return parsedSourceDocumentSchema.parse({
    format: 'csv',
    sourceName: input.sourceName,
    discoveredFields: headers,
    records: rows.slice(1).map((row, recordIndex) => ({
      recordIndex,
      location: {
        kind: 'csv-row',
        rowNumber: row.info.lines,
      },
      values: Object.fromEntries(
        headers.map((header, columnIndex) => {
          const value = row.record[columnIndex] ?? '';
          return [header, value === '' ? null : value];
        }),
      ),
    })),
  });
}

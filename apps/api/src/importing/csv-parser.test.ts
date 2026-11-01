import { describe, expect, it } from 'vitest';

import {
  CsvSourceError,
  parseCsvSource,
  type CsvSourceErrorCode,
} from './csv-parser.js';

type InvalidCsvCase = {
  content: string;
  code: CsvSourceErrorCode;
};

describe('parseCsvSource', () => {
  it('parses semicolon-separated supplier rows into the shared contract', () => {
    const document = parseCsvSource({
      sourceName: 'supplier.csv',
      delimiter: 'semicolon',
      content:
        'sku;ean;title;price\nITEM-1;5701234567898;"Protective gear, blue";249,95\nITEM-2;;;0',
    });

    expect(document).toEqual({
      format: 'csv',
      sourceName: 'supplier.csv',
      discoveredFields: ['sku', 'ean', 'title', 'price'],
      records: [
        {
          recordIndex: 0,
          location: { kind: 'csv-row', rowNumber: 2 },
          values: {
            sku: 'ITEM-1',
            ean: '5701234567898',
            title: 'Protective gear, blue',
            price: '249,95',
          },
        },
        {
          recordIndex: 1,
          location: { kind: 'csv-row', rowNumber: 3 },
          values: {
            sku: 'ITEM-2',
            ean: null,
            title: null,
            price: '0',
          },
        },
      ],
    });
  });

  it('supports comma-separated CSV, UTF-8 BOM and empty lines', () => {
    const document = parseCsvSource({
      sourceName: 'comma.csv',
      delimiter: 'comma',
      content: '\uFEFFsku,title\r\n\r\nITEM-1,"Helmet, black"\r\n',
    });

    expect(document.discoveredFields).toEqual(['sku', 'title']);
    expect(document.records[0]).toMatchObject({
      location: { kind: 'csv-row', rowNumber: 3 },
      values: { sku: 'ITEM-1', title: 'Helmet, black' },
    });
  });

  it('preserves surrounding whitespace in values for explicit transformations', () => {
    const document = parseCsvSource({
      sourceName: 'whitespace.csv',
      delimiter: 'semicolon',
      content: ' sku ; title \n ITEM-1 ; Product name ',
    });

    expect(document.discoveredFields).toEqual(['sku', 'title']);
    expect(document.records[0]?.values).toEqual({
      sku: ' ITEM-1 ',
      title: ' Product name ',
    });
  });

  it.each<InvalidCsvCase>([
    {
      content: '',
      code: 'CSV_MISSING_HEADER',
    },
    {
      content: 'sku;;title\nITEM-1;;Helmet',
      code: 'CSV_EMPTY_HEADER',
    },
    {
      content: 'sku;sku\nITEM-1;ITEM-2',
      code: 'CSV_DUPLICATE_HEADER',
    },
    {
      content: 'sku;title\nITEM-1',
      code: 'CSV_INVALID_FORMAT',
    },
  ])('rejects invalid CSV with $code', ({ content, code }) => {
    try {
      parseCsvSource({
        sourceName: 'invalid.csv',
        delimiter: 'semicolon',
        content,
      });
      expect.unreachable('Den ugyldige CSV-fil skulle være blevet afvist.');
    } catch (error) {
      expect(error).toBeInstanceOf(CsvSourceError);
      expect((error as CsvSourceError).code).toBe(code);
    }
  });
});

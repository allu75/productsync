import { XMLParser, XMLValidator } from 'fast-xml-parser';

import {
  parsedSourceDocumentSchema,
  type ParsedSourceDocument,
} from './source-document.js';

const XML_NAME = /^[A-Za-z_][A-Za-z0-9_.-]*$/;
const ATTRIBUTE_PREFIX = '@';
const TEXT_NODE = '#text';
const MAX_FIELD_SEGMENTS = 2;

export type ParseXmlSourceInput = {
  sourceName: string;
  content: string;
  recordPath: string;
};

export type XmlSourceErrorCode =
  | 'XML_INVALID_FORMAT'
  | 'XML_UNSAFE_CONSTRUCT'
  | 'XML_NAMESPACE_UNSUPPORTED'
  | 'XML_INVALID_RECORD_PATH'
  | 'XML_RECORD_PATH_NOT_FOUND'
  | 'XML_COMPLEX_RECORD';

export class XmlSourceError extends Error {
  constructor(
    public readonly code: XmlSourceErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'XmlSourceError';
  }
}

type XmlObject = Record<string, unknown>;

function isXmlObject(value: unknown): value is XmlObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function rejectUnsupportedDocumentFeatures(content: string): void {
  if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(content)) {
    throw new XmlSourceError(
      'XML_UNSAFE_CONSTRUCT',
      'XML-filer med DOCTYPE eller brugerdefinerede entities understøttes ikke.',
    );
  }

  if (
    /\sxmlns(?::[A-Za-z_][\w.-]*)?\s*=/i.test(content) ||
    /<\/?[A-Za-z_][\w.-]*:[A-Za-z_][\w.-]*/.test(content)
  ) {
    throw new XmlSourceError(
      'XML_NAMESPACE_UNSUPPORTED',
      'XML namespaces understøttes ikke i bachelorversionen.',
    );
  }
}

function validateRecordPath(recordPath: string): string[] {
  const segments = recordPath.split('.').map((segment) => segment.trim());

  if (
    segments.length === 0 ||
    segments.some((segment) => !XML_NAME.test(segment))
  ) {
    throw new XmlSourceError(
      'XML_INVALID_RECORD_PATH',
      'XML-poststien skal bestå af simple elementnavne adskilt med punktum.',
    );
  }

  return segments;
}

function parseXml(content: string): XmlObject {
  const validationResult = XMLValidator.validate(content);
  if (validationResult !== true) {
    throw new XmlSourceError(
      'XML_INVALID_FORMAT',
      `XML-filen er ugyldig ved linje ${validationResult.err.line}, kolonne ${validationResult.err.col}: ${validationResult.err.msg}`,
    );
  }

  try {
    const parsed: unknown = new XMLParser({
      attributeNamePrefix: ATTRIBUTE_PREFIX,
      ignoreAttributes: false,
      parseAttributeValue: false,
      parseTagValue: false,
      processEntities: true,
      trimValues: true,
    }).parse(content);

    if (!isXmlObject(parsed)) {
      throw new Error('Dokumentets rod var ikke et XML-element.');
    }

    return parsed;
  } catch (error) {
    throw new XmlSourceError(
      'XML_INVALID_FORMAT',
      `XML-filen kunne ikke læses: ${error instanceof Error ? error.message : 'ukendt fejl'}`,
      { cause: error },
    );
  }
}

function findRecords(document: XmlObject, path: string[]): XmlObject[] {
  let current: unknown = document;

  for (const [index, segment] of path.entries()) {
    if (!isXmlObject(current) || !(segment in current)) {
      throw new XmlSourceError(
        'XML_RECORD_PATH_NOT_FOUND',
        `XML-poststien blev ikke fundet ved elementet "${segment}".`,
      );
    }

    current = current[segment];

    if (Array.isArray(current) && index !== path.length - 1) {
      throw new XmlSourceError(
        'XML_INVALID_RECORD_PATH',
        `XML-poststien bliver gentaget før sidste element ved "${segment}".`,
      );
    }
  }

  const records = Array.isArray(current) ? current : [current];
  if (records.length === 0 || records.some((record) => !isXmlObject(record))) {
    throw new XmlSourceError(
      'XML_COMPLEX_RECORD',
      'Den valgte XML-poststi skal pege på et eller flere elementer med underfelter.',
    );
  }

  return records as XmlObject[];
}

function scalarToText(value: unknown, fieldPath: string): string | null {
  if (value === '' || value === null || value === undefined) {
    return null;
  }

  if (typeof value !== 'string') {
    throw new XmlSourceError(
      'XML_COMPLEX_RECORD',
      `XML-feltet "${fieldPath}" havde en ikke-understøttet værdi.`,
    );
  }

  return value;
}

function flattenRecord(record: XmlObject): Record<string, string | null> {
  const values: Record<string, string | null> = {};

  function visit(object: XmlObject, parentSegments: string[]): void {
    const keys = Object.keys(object);
    const childKeys = keys.filter(
      (key) => !key.startsWith(ATTRIBUTE_PREFIX) && key !== TEXT_NODE,
    );

    if (TEXT_NODE in object && childKeys.length > 0) {
      throw new XmlSourceError(
        'XML_COMPLEX_RECORD',
        `XML-feltet "${parentSegments.join('.')}" blander tekst og underelementer.`,
      );
    }

    const entries = Object.entries(object);
    const orderedEntries = [
      ...entries.filter(([key]) => key.startsWith(ATTRIBUTE_PREFIX)),
      ...entries.filter(([key]) => !key.startsWith(ATTRIBUTE_PREFIX)),
    ];

    for (const [key, value] of orderedEntries) {
      if (key === TEXT_NODE) {
        if (parentSegments.length === 0) {
          throw new XmlSourceError(
            'XML_COMPLEX_RECORD',
            'XML-posten må ikke indeholde løs tekst.',
          );
        }
        values[parentSegments.join('.')] = scalarToText(
          value,
          parentSegments.join('.'),
        );
        continue;
      }

      const isAttribute = key.startsWith(ATTRIBUTE_PREFIX);
      const cleanKey = isAttribute ? key.slice(ATTRIBUTE_PREFIX.length) : key;
      if (!XML_NAME.test(cleanKey)) {
        throw new XmlSourceError(
          'XML_COMPLEX_RECORD',
          `XML-feltnavnet "${cleanKey}" understøttes ikke.`,
        );
      }

      const pathSegments = [...parentSegments, key];
      const fieldPath = pathSegments.join('.');

      if (Array.isArray(value)) {
        throw new XmlSourceError(
          'XML_COMPLEX_RECORD',
          `XML-feltet "${fieldPath}" forekommer flere gange i samme post.`,
        );
      }

      if (isXmlObject(value)) {
        if (pathSegments.length >= MAX_FIELD_SEGMENTS) {
          throw new XmlSourceError(
            'XML_COMPLEX_RECORD',
            `XML-feltet "${fieldPath}" er indlejret dybere end MVP'en understøtter.`,
          );
        }
        visit(value, pathSegments);
        continue;
      }

      if (pathSegments.length > MAX_FIELD_SEGMENTS) {
        throw new XmlSourceError(
          'XML_COMPLEX_RECORD',
          `XML-feltet "${fieldPath}" er indlejret dybere end MVP'en understøtter.`,
        );
      }

      values[fieldPath] = scalarToText(value, fieldPath);
    }
  }

  visit(record, []);
  return values;
}

export function parseXmlSource(
  input: ParseXmlSourceInput,
): ParsedSourceDocument {
  rejectUnsupportedDocumentFeatures(input.content);
  const path = validateRecordPath(input.recordPath);
  const document = parseXml(input.content);
  const rawRecords = findRecords(document, path);
  const flattenedRecords = rawRecords.map(flattenRecord);
  const discoveredFields = [
    ...new Set(flattenedRecords.flatMap((record) => Object.keys(record))),
  ];

  return parsedSourceDocumentSchema.parse({
    format: 'xml',
    sourceName: input.sourceName,
    discoveredFields,
    records: flattenedRecords.map((values, recordIndex) => ({
      recordIndex,
      location: {
        kind: 'xml-element',
        elementPath: input.recordPath,
        occurrence: recordIndex + 1,
      },
      values: Object.fromEntries(
        discoveredFields.map((field) => [field, values[field] ?? null]),
      ),
    })),
  });
}

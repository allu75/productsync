import { describe, expect, it } from 'vitest';

import {
  parseXmlSource,
  XmlSourceError,
  type XmlSourceErrorCode,
} from './xml-parser.js';

type InvalidXmlCase = {
  description: string;
  content: string;
  recordPath: string;
  code: XmlSourceErrorCode;
};

describe('parseXmlSource', () => {
  it('parses repeated elements, attributes and nested fields into the shared contract', () => {
    const document = parseXmlSource({
      sourceName: 'supplier.xml',
      recordPath: 'catalog.products.product',
      content: `
        <catalog>
          <products>
            <product id="p-1">
              <sku>ITEM-1</sku>
              <ean>5701234567898</ean>
              <dimensions unit="mm"><width>115</width></dimensions>
            </product>
            <product id="p-2">
              <sku>ITEM-2</sku>
              <ean></ean>
              <dimensions unit="mm"><width>0</width></dimensions>
            </product>
          </products>
        </catalog>`,
    });

    expect(document).toEqual({
      format: 'xml',
      sourceName: 'supplier.xml',
      discoveredFields: [
        '@id',
        'sku',
        'ean',
        'dimensions.@unit',
        'dimensions.width',
      ],
      records: [
        {
          recordIndex: 0,
          location: {
            kind: 'xml-element',
            elementPath: 'catalog.products.product',
            occurrence: 1,
          },
          values: {
            '@id': 'p-1',
            sku: 'ITEM-1',
            ean: '5701234567898',
            'dimensions.@unit': 'mm',
            'dimensions.width': '115',
          },
        },
        {
          recordIndex: 1,
          location: {
            kind: 'xml-element',
            elementPath: 'catalog.products.product',
            occurrence: 2,
          },
          values: {
            '@id': 'p-2',
            sku: 'ITEM-2',
            ean: null,
            'dimensions.@unit': 'mm',
            'dimensions.width': '0',
          },
        },
      ],
    });
  });

  it('fills fields missing from individual records with null', () => {
    const document = parseXmlSource({
      sourceName: 'optional.xml',
      recordPath: 'data.product',
      content:
        '<data><product><sku>A</sku></product><product><sku>B</sku><ean>123</ean></product></data>',
    });

    expect(document.discoveredFields).toEqual(['sku', 'ean']);
    expect(document.records[0]?.values).toEqual({ sku: 'A', ean: null });
  });

  it.each<InvalidXmlCase>([
    {
      description: 'invalid syntax',
      content: '<data><product></data>',
      recordPath: 'data.product',
      code: 'XML_INVALID_FORMAT',
    },
    {
      description: 'DOCTYPE',
      content: '<!DOCTYPE data><data><product><sku>A</sku></product></data>',
      recordPath: 'data.product',
      code: 'XML_UNSAFE_CONSTRUCT',
    },
    {
      description: 'namespace',
      content:
        '<data xmlns:x="urn:test"><x:product><sku>A</sku></x:product></data>',
      recordPath: 'data.product',
      code: 'XML_NAMESPACE_UNSUPPORTED',
    },
    {
      description: 'missing record path',
      content: '<data><product><sku>A</sku></product></data>',
      recordPath: 'data.items.item',
      code: 'XML_RECORD_PATH_NOT_FOUND',
    },
    {
      description: 'repeated field in one record',
      content:
        '<data><product><image>a.jpg</image><image>b.jpg</image></product></data>',
      recordPath: 'data.product',
      code: 'XML_COMPLEX_RECORD',
    },
    {
      description: 'mixed content',
      content:
        '<data><product><description>Text <b>bold</b></description></product></data>',
      recordPath: 'data.product',
      code: 'XML_COMPLEX_RECORD',
    },
    {
      description: 'excessive nesting',
      content:
        '<data><product><technical><dimensions><width>10</width></dimensions></technical></product></data>',
      recordPath: 'data.product',
      code: 'XML_COMPLEX_RECORD',
    },
  ])('rejects $description with $code', ({ content, recordPath, code }) => {
    try {
      parseXmlSource({
        sourceName: 'invalid.xml',
        content,
        recordPath,
      });
      expect.unreachable('Den ikke-understøttede XML-fil skulle være afvist.');
    } catch (error) {
      expect(error).toBeInstanceOf(XmlSourceError);
      expect((error as XmlSourceError).code).toBe(code);
    }
  });
});

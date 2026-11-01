import { describe, expect, it, vi } from 'vitest';
import {
  analyzeProductSchema,
  inspectProductSchemas,
} from './product-schema.js';

const blankXml =
  '<prestashop><product><id></id><price></price><name><language id="1"></language></name><associations><categories></categories></associations></product></prestashop>';
const synopsisXml =
  '<prestashop><product><id readOnly="true"></id><price required="true" format="isPrice"></price><name required="true" maxSize="128"><language id="1"></language></name><associations></associations></product></prestashop>';

describe('PrestaShop product schemas', () => {
  it('extracts only direct product fields and their constraints', () => {
    expect(analyzeProductSchema(blankXml, synopsisXml)).toEqual({
      blankFieldNames: ['id', 'price', 'name', 'associations'],
      synopsisFields: [
        {
          name: 'id',
          required: false,
          readOnly: true,
          format: null,
          maxSize: null,
        },
        {
          name: 'price',
          required: true,
          readOnly: false,
          format: 'isPrice',
          maxSize: null,
        },
        {
          name: 'name',
          required: true,
          readOnly: false,
          format: null,
          maxSize: 128,
        },
        {
          name: 'associations',
          required: false,
          readOnly: false,
          format: null,
          maxSize: null,
        },
      ],
    });
  });

  it('fetches blank and synopsis without writing', async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(blankXml))
      .mockResolvedValueOnce(new Response(synopsisXml));

    await inspectProductSchemas(
      { baseUrl: 'http://localhost:8080', apiKey: 'A'.repeat(32) },
      fetchImplementation,
    );

    expect(fetchImplementation).toHaveBeenCalledTimes(2);
    for (const [, init] of fetchImplementation.mock.calls) {
      expect(init?.method).toBeUndefined();
    }
  });

  it('rejects an unknown XML structure', () => {
    expect(() => analyzeProductSchema('<html />', synopsisXml)).toThrow(
      'ukendt XML-format',
    );
  });
});

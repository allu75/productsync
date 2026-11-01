import type { PrestaShopCredentials } from './client.js';
import { requestPrestaShop } from './request.js';

export interface PrestaShopSchemaField {
  name: string;
  required: boolean;
  readOnly: boolean;
  format: string | null;
  maxSize: number | null;
}

export interface PrestaShopProductSchemaAnalysis {
  blankFieldNames: string[];
  synopsisFields: PrestaShopSchemaField[];
}

function attributeValue(attributes: string, name: string): string | null {
  const match = new RegExp(`\\s${name}="([^"]*)"`).exec(attributes);
  return match?.[1] ?? null;
}

export function analyzeProductSchema(
  blankXml: string,
  synopsisXml: string,
): PrestaShopProductSchemaAnalysis {
  return {
    blankFieldNames: topLevelProductFields(blankXml).map(({ name }) => name),
    synopsisFields: topLevelProductFields(synopsisXml).map(
      ({ name, attributes }) => {
        const maxSize = attributeValue(attributes, 'maxSize');
        return {
          name,
          required: attributeValue(attributes, 'required') === 'true',
          readOnly: attributeValue(attributes, 'readOnly') === 'true',
          format: attributeValue(attributes, 'format'),
          maxSize: maxSize ? Number(maxSize) : null,
        };
      },
    ),
  };
}

function topLevelProductFields(
  xml: string,
): Array<{ name: string; attributes: string }> {
  const fields: Array<{ name: string; attributes: string }> = [];
  const stack: string[] = [];
  const tagPattern = /<\/?([A-Za-z_][\w:.-]*)([^>]*)>/g;
  let match: RegExpExecArray | null;

  while ((match = tagPattern.exec(xml))) {
    const [tag, name = '', attributes = ''] = match;
    const closing = tag.startsWith('</');
    const selfClosing = tag.endsWith('/>');

    if (closing) {
      stack.pop();
      continue;
    }

    if (
      stack.length === 2 &&
      stack[0] === 'prestashop' &&
      stack[1] === 'product'
    ) {
      fields.push({ name, attributes });
    }

    if (!selfClosing) {
      stack.push(name);
    }
  }

  if (fields.length === 0) {
    throw new Error('PrestaShop-produktskemaet havde et ukendt XML-format.');
  }

  return fields;
}

async function fetchProductSchema(
  credentials: PrestaShopCredentials,
  schema: 'blank' | 'synopsis',
  fetchImplementation: typeof fetch,
): Promise<string> {
  const url = new URL('/api/products', credentials.baseUrl);
  url.searchParams.set('schema', schema);
  const response = await requestPrestaShop(
    credentials,
    url,
    { headers: { Accept: 'application/xml' } },
    fetchImplementation,
  );
  return response.text();
}

export async function inspectProductSchemas(
  credentials: PrestaShopCredentials,
  fetchImplementation: typeof fetch = fetch,
): Promise<PrestaShopProductSchemaAnalysis> {
  const [blankXml, synopsisXml] = await Promise.all([
    fetchProductSchema(credentials, 'blank', fetchImplementation),
    fetchProductSchema(credentials, 'synopsis', fetchImplementation),
  ]);
  return analyzeProductSchema(blankXml, synopsisXml);
}

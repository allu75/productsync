import { Router, type Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedUser } from '../auth/auth-service.js';
import { CsvSourceError, parseCsvSource } from '../importing/csv-parser.js';
import { XmlSourceError, parseXmlSource } from '../importing/xml-parser.js';

const MAX_SOURCE_SIZE = 1_000_000;
const previewRequestSchema = z
  .object({
    sourceName: z.string().trim().min(1).max(255),
    format: z.enum(['csv', 'xml']),
    content: z.string().min(1).max(MAX_SOURCE_SIZE),
    delimiter: z.enum(['comma', 'semicolon']).optional(),
    recordPath: z.string().trim().min(1).max(255).optional(),
  })
  .strict()
  .superRefine((input, context) => {
    if (input.format === 'csv' && !input.delimiter) {
      context.addIssue({
        code: 'custom',
        path: ['delimiter'],
        message: 'CSV-filer kræver et skilletegn.',
      });
    }
    if (input.format === 'xml' && !input.recordPath) {
      context.addIssue({
        code: 'custom',
        path: ['recordPath'],
        message: 'XML-filer kræver en poststi.',
      });
    }
  });

function authenticatedUser(response: Response) {
  return response.locals.authenticatedUser as AuthenticatedUser | undefined;
}

export function createImportPreviewRouter(): Router {
  const router = Router();

  router.post('/import/preview', (request, response) => {
    if (!authenticatedUser(response)) {
      response.status(401).json({ code: 'AUTHENTICATION_REQUIRED' });
      return;
    }

    const input = previewRequestSchema.safeParse(request.body);
    if (!input.success) {
      response.status(422).json({ code: 'INVALID_IMPORT_PREVIEW_REQUEST' });
      return;
    }

    try {
      const document =
        input.data.format === 'csv'
          ? parseCsvSource({
              sourceName: input.data.sourceName,
              content: input.data.content,
              delimiter: input.data.delimiter!,
            })
          : parseXmlSource({
              sourceName: input.data.sourceName,
              content: input.data.content,
              recordPath: input.data.recordPath!,
            });

      response.json({
        preview: {
          sourceName: document.sourceName,
          format: document.format,
          discoveredFields: document.discoveredFields,
          recordCount: document.records.length,
          records: document.records.slice(0, 5),
          truncated: document.records.length > 5,
        },
      });
    } catch (error) {
      if (error instanceof CsvSourceError || error instanceof XmlSourceError) {
        response.status(422).json({ code: error.code, message: error.message });
        return;
      }
      throw error;
    }
  });

  return router;
}
